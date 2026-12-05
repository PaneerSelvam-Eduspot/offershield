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
    test: match(/(you\s+(are|have\s+been|r)\s+(selected|shortlisted)|congratulations)/i),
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