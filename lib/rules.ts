export type Severity = "high" | "medium" | "low";

export interface Flag {
  id: string;
  severity: Severity;
  title: string;
  why: string;
  evidence: string;
}

export interface RuleResult {
  score: number;
  level: "high" | "suspicious" | "ok";
  flags: Flag[];
}

interface Rule {
  id: string;
  severity: Severity;
  weight: number;
  title: string;
  why: string;
  test: (text: string) => string | null; // returns matched evidence or null
}

const match = (re: RegExp) => (text: string) => {
  const m = text.match(re);
  return m ? m[0] : null;
};

const RULES: Rule[] = [
  {
    id: "upi-job-payment",
    severity: "high",
    weight: 40,
    title: "They ask you to pay for the job",
    why: "A job or internship should not require a fee. Do not send money to a UPI address.",
    test: match(/(pay|send|transfer)\s+(the\s+)?(fee|money|amount|rs\.?\s*\d+|inr\s*\d+)[^\n]{0,80}@(?:oksbi|okhdfcbank|okicici|okaxis|ybl|ibl|axl|paytm|apl|upi|sbi|icici|hdfcbank|axisbank)\b|(?:fee|registration|training|security)\s+(?:is\s+)?(?:payable|pay)\s+(?:to\s+)?[\w.+-]+@(?:oksbi|okhdfcbank|okicici|okaxis|ybl|ibl|axl|paytm|apl|upi|sbi|icici|hdfcbank|axisbank)\b/i),
  },
  {
    id: "pay-to-train",
    severity: "high",
    weight: 40,
    title: "They want money from you",
    why: "Real companies pay interns. They never charge for training, registration, kits or deposits.",
    test: match(
      /(paid\s+training|training\s+(fee|cost|charges?)|registration\s+fee|security\s+deposit|kit\s+fee|processing\s+fee|pay\s+(rs\.?|₹|inr)?\s*\d[\d,]*)/i
    ),
  },
  {
    id: "fake-discount",
    severity: "high",
    weight: 25,
    title: "Fake 'original price' or scholarship",
    why: "A job is not a course. Showing a high 'original price' and a 'scholarship' is a trick to make a fee feel like a bargain.",
    test: match(/(original\s+(price|fee|cost)|scholarship|waived|special\s+discount)/i),
  },
  {
    id: "govt-claim",
    severity: "medium",
    weight: 20,
    title: "Claims to be government supported",
    why: "Scammers borrow government names to look trusted. Ask for the scheme name and verify it on the official website.",
    test: match(
      /(government|govt\.?)\s*(supported|approved|backed|certified|recognised|recognized|sponsored)/i
    ),
  },
  {
    id: "no-interview",
    severity: "medium",
    weight: 20,
    title: "'Selected' without a real interview",
    why: "Genuine offers follow an application and an interview or test. Being picked out of nowhere is a hook.",
    test: match(/you\s+(are|have\s+been|r)\s+(selected|shortlisted)/i),
  },
  {
    id: "gpa-excuse",
    severity: "low",
    weight: 10,
    title: "Vague selection reason (GPA/marks)",
    why: "Vague answers about how you were shortlisted are a warning sign. A real recruiter can explain the process clearly.",
    test: match(/(c?gpa|based\s+on\s+(your\s+)?(marks|percentage|score))/i),
  },
  {
    id: "mnc-claim",
    severity: "low",
    weight: 10,
    title: "Vague 'top MNC professionals' claim",
    why: "No names, no companies. Unverifiable claims are used to build false trust.",
    test: match(/(top\s+mnc|mnc\s+professionals|industry\s+experts)/i),
  },
  {
    id: "urgency",
    severity: "medium",
    weight: 15,
    title: "Pressure to act fast",
    why: "Scammers rush you so you don't stop and check.",
    test: match(
      /(limited\s+(seats|slots)|last\s+date|hurry|within\s+\d+\s*(hours|hrs)|today\s+only|confirm\s+(now|today))/i
    ),
  },
  {
    id: "stipend-too-good",
    severity: "medium",
    weight: 15,
    title: "Unrealistic stipend for a fresher",
    why: "A high fixed stipend plus easy 'performance bonuses' for freshers is bait.",
    test: (t) => {
      const m = t.match(/stipend[^.\n]{0,80}?(\d{2},?\d{3})/i);
      if (!m) return null;
      const amount = parseInt(m[1].replace(",", ""), 10);
      return amount >= 15000 && /(intern|fresher|training)/i.test(t) ? m[0] : null;
    },
  },
  {
    id: "onsite-online-mismatch",
    severity: "low",
    weight: 10,
    title: "'Onsite' but handled online",
    why: "If it's truly onsite, why is everything on WhatsApp or online calls? A real office does not need that.",
    test: (t) =>
      /on[\s-]?site/i.test(t) && /(online|whatsapp|zoom|google\s*meet|telegram)/i.test(t)
        ? "onsite + online contact"
        : null,
  },
  {
    id: "bad-company-id",
    severity: "medium",
    weight: 25,
    title: "The company ID they sent does not add up",
    why: "A Pvt Ltd company's PAN has the letter C as its 4th character, and a CIN is exactly 21 characters in a fixed pattern. Fake documents often get this wrong.",
    test: (t) => {
      const up = t.toUpperCase();
      const cin = up.match(/\bCIN\b\s*(?:NO\.?|NUMBER)?\s*[:\-]?\s*([A-Z0-9]{10,25})/);
      if (cin && !/^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(cin[1])) return `CIN ${cin[1]}`;
      const pan = up.match(/\bPAN\b\s*(?:NO\.?|NUMBER)?\s*[:\-]?\s*([A-Z]{5}\d{4}[A-Z])\b/);
      if (pan && pan[1][3] !== "C" && /\b(PVT|PRIVATE|LIMITED|LTD)\b/.test(up)) return `PAN ${pan[1]}`;
      return null;
    }
   },
    {
    id: "free-labour",
    severity: "medium",
    weight: 20,
    title: "Looks like free or underpaid work",
    why: "Some fake internships take a fee, then give real work with no pay, only a certificate, or a stipend 'later'. Ask for the stipend amount, payment date and work hours in a signed offer letter first.",
    test: match(
      /(unpaid|no\s+stipend|certificate\s+only|stipend\s+(will\s+be\s+)?(given|paid|credited)\s+after|refer(ral)?\s*(and|&)\s*earn|bring\s+(your\s+)?friends|performance[\s-]based\s+(stipend|pay|salary))/i
    ),
  },
    {
    id: "asks-secret-codes",
    severity: "high",
    weight: 35,
    title: "Asks for codes, PINs or card details",
    why: "No employer needs your OTP, UPI PIN, CVV, card number or remote access to your phone. These only let scammers take your money.",
    test: match(/(\botp\b|upi\s*pin|\bcvv\b|card\s+(number|details)|net\s*banking|screen\s*share|anydesk|teamviewer)/i),
  },
  {
    id: "asks-documents",
    severity: "medium",
    weight: 15,
    title: "Asks for your ID or bank details early",
    why: "Genuine companies ask for Aadhaar, PAN or bank details only after you have a signed offer letter and you have verified them. Never before.",
    test: match(/(aadhaar|aadhar|pan\s+card|bank\s+(account\s+)?(details|number)|send\s+(your\s+)?(documents|certificates))/i),
  },
  {
    id: "secrecy-threat",
    severity: "high",
    weight: 30,
    title: "Tells you to keep it secret or pressures you",
    why: "Scammers isolate you so nobody can warn you. A real employer never says 'don't tell anyone' or threatens to cancel your offer or take legal action.",
    test: match(/(don'?t\s+(tell|share|inform|discuss)|do\s+not\s+(tell|share|inform|discuss)|keep\s+(it|this)\s+secret|offer\s+(will\s+be\s+)?(cancel|withdraw|revok)\w*|legal\s+action)/i),
  },
];


export function runRules(text: string): RuleResult {
  const flags: Flag[] = [];
  let score = 0;

  for (const rule of RULES) {
    const evidence = rule.test(text);
    if (evidence) {
      score += rule.weight;
      flags.push({
        id: rule.id,
        severity: rule.severity,
        title: rule.title,
        why: rule.why,
        evidence,
      });
    }
  }

  score = Math.min(score, 100);
  const level = score >= 40 ? "high" : score >= 20 ? "suspicious" : "ok";
  return { score, level, flags };
}
