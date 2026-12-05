import { NextResponse } from "next/server";
import { GoogleGenerativeAI, Part } from "@google/generative-ai";
import { runRules } from "@/lib/rules";
import { extractEntities } from "@/lib/entities";

const MODEL = "gemini-3.5-flash-lite";

type Level = "high" | "suspicious" | "ok";
const RANK: Record<Level, number> = { ok: 0, suspicious: 1, high: 2 };

interface AiResult {
  extractedText?: string;
  level?: Level;
  summary?: string;
  extraFlags?: { title: string; why: string }[];
  questionsToAsk?: string[];
  nextSteps?: string[];
}

const PROMPT = `You are OfferShield, a fraud checker that protects job seekers in India from fake job and internship offers.
The reader may be a scared first-time job seeker, maybe an elderly parent. Write at a Class 6 reading level. Use sentences of 12 words or fewer. No jargon, no long explanations. Speak directly to the reader ("you").

Be accurate, not alarmist:
- If the text is a greeting, a question, or has no job or offer content, return level "ok", set summary to "There is not enough here to judge. Paste the full message.", and leave extraFlags, questionsToAsk and nextSteps empty.
- A normal offer that follows an interview, charges no fee and comes from a company email or portal is "ok". Do not flag normal HR language.
- A company PAN, CIN, website or LinkedIn page is NOT proof an offer is genuine. Scammers copy these from real companies. Never treat them as a trust signal.
- Use "high" only for a fee, a request for OTP, PIN, card or bank details, threats or secrecy, or several strong red flags together. Use "suspicious" for fewer or weaker signals.
- Also watch for unpaid or underpaid work, certificate-only internships, a stipend promised "later", and being asked to recruit friends.
- Never say a named company is a fraud. Say the message matches known scam patterns.

Look for: fees or "paid training", fake original price or scholarship, claims of government support, vague "top MNC" trainers, selection without an interview, unrealistic stipend for freshers, onsite offers handled fully online, urgency, WhatsApp or Telegram-only contact, fake-looking posters or letters.

Return ONLY JSON in this shape:
{
  "extractedText": "all text you can read from the image, or empty string",
  "level": "high" | "suspicious" | "ok",
  "summary": "2 short sentences. First say plainly: trust it or not. Then give the main reason.",
  "extraFlags": [{ "title": "short title", "why": "one simple sentence" }],
  "questionsToAsk": ["up to 3 short questions the person should ask the sender"],
  "nextSteps": ["up to 3 short, safe actions, most urgent first"]
}
Only add extraFlags for real problems you see. Never invent facts about a specific company.`;

export async function POST(req: Request) {
  let body: { text?: string; image?: { data: string; mimeType: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const text = String(body.text ?? "").slice(0, 5000);
  const image = body.image;

 if (!image && text.trim().split(/\s+/).length < 6 && extractEntities(text).length === 0) {
    return NextResponse.json(
      { error: "That's too short for me to check. Please paste the full message they sent you, or upload a screenshot." },
      { status: 400 }
    );
  }

  let ai: AiResult | null = null;
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");
    const model = genAI.getGenerativeModel({
      model: MODEL,
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    });
    const parts: Part[] = [{ text: `${PROMPT}\n\nMESSAGE:\n${text || "(see image)"}` }];
    if (image) parts.push({ inlineData: { data: image.data, mimeType: image.mimeType } });
    const result = await model.generateContent(parts);
    ai = JSON.parse(result.response.text()) as AiResult;
  } catch (e) {
    console.error("Gemini failed:", e);
  }

  // Rules run on typed text plus anything Gemini read from the image
  const rules = runRules(`${text}\n${ai?.extractedText ?? ""}`);
  const entities = extractEntities(`${text}\n${ai?.extractedText ?? ""}`);

  // Final verdict = the more cautious of rules and AI
  const aiLevel: Level = ai?.level && ai.level in RANK ? ai.level : "ok";
  // The AI alone can raise "suspicious", but "high" needs at least one rule flag as evidence
  const aiCapped: Level = aiLevel === "high" && rules.flags.length === 0 ? "suspicious" : aiLevel;
  const base: Level = RANK[aiCapped] > RANK[rules.level] ? aiCapped : rules.level;
  const level: Level = base === "ok" && entities.some((e) => e.verdict === "risky") ? "suspicious" : base;

  if (!ai && rules.flags.length === 0 && image && !text.trim()) {
    return NextResponse.json({ error: "Could not read the image. Please paste the text instead." }, { status: 502 });
  }

  return NextResponse.json({
    level,
    score: rules.score,
    summary: ai?.summary ?? null,
    flags: rules.flags,
    aiFlags: ai?.extraFlags ?? [],
    questionsToAsk: ai?.questionsToAsk ?? [],
    nextSteps: ai?.nextSteps ?? [],
    aiAvailable: ai !== null,
    checks: entities,
  });
}