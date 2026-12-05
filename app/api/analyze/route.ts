import { NextResponse } from "next/server";
import { GoogleGenerativeAI, Part } from "@google/generative-ai";
import { runRules } from "@/lib/rules";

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
The reader may be a scared first-time job seeker. Use very simple English and short sentences.

Look for: fees or "paid training", fake original price or scholarship, claims of government support, vague "top MNC" trainers, selection without an interview, unrealistic stipend for freshers, onsite offers handled fully online, urgency, WhatsApp or Telegram-only contact, fake-looking posters or letters.

Return ONLY JSON in this shape:
{
  "extractedText": "all text you can read from the image, or empty string",
  "level": "high" | "suspicious" | "ok",
  "summary": "2 sentences max. Say plainly whether to trust it and why.",
  "extraFlags": [{ "title": "short title", "why": "one simple sentence" }],
  "questionsToAsk": ["3 to 5 questions the person should ask the sender"],
  "nextSteps": ["3 to 4 concrete safe actions"]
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

  if (!text.trim() && !image) {
    return NextResponse.json({ error: "Please paste the message or upload a screenshot." }, { status: 400 });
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

  // Final verdict = the more cautious of rules and AI
  const aiLevel: Level = ai?.level && ai.level in RANK ? ai.level : "ok";
  const level: Level = RANK[aiLevel] > RANK[rules.level] ? aiLevel : rules.level;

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
  });
}