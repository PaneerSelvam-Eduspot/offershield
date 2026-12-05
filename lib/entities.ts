export type EntityKind = "phone" | "link" | "email" | "upi";

export interface Entity {
  kind: EntityKind;
  value: string;
  verdict: "risky" | "caution" | "info";
  notes: string[];
}

const UPI_HANDLES =
  "oksbi|okhdfcbank|okicici|okaxis|ybl|ibl|axl|paytm|apl|upi|sbi|icici|hdfcbank|axisbank|pnb|barodampay|fbl|postbank";
const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "cutt.ly", "rb.gy", "is.gd", "shorturl.at", "goo.gl"];
const CHAT_LINKS = ["wa.me", "chat.whatsapp.com", "t.me", "telegram.me"];
const FREE_MAIL = ["gmail.com", "yahoo.com", "yahoo.in", "outlook.com", "hotmail.com", "rediffmail.com", "proton.me", "protonmail.com"];
const BAD_TLD = /\.(xyz|top|click|icu|buzz|cfd|sbs|rest|vip|work|shop|site|online|live)$/;
const VERDICTS: Entity["verdict"][] = ["info", "caution", "risky"];

function checkPhone(raw: string): Entity {
  const value = raw.trim();
  return {
    kind: "phone",
    value,
    verdict: "info",
    notes: ["A phone number alone cannot confirm who sent this message. Search for independent reports and verify through the company’s official site."],
  };
}

function checkUpi(raw: string): Entity {
  return {
    kind: "upi",
    value: raw,
    verdict: "info",
    notes: [
      "This is a UPI address. Its presence alone does not show that you were asked to pay.",
      "If the sender requests a job or training fee, do not pay it.",
    ],
  };
}

function checkEmail(raw: string): Entity {
  const domain = raw.split("@")[1].toLowerCase();
  const notes: string[] = [];
  let level = 0;
  if (FREE_MAIL.includes(domain)) {
    level = 1;
    notes.push(`A free email address (${domain}). Real HR teams use their company email, like name@company.com.`);
  }
  if (BAD_TLD.test(domain)) {
    level = 1;
    notes.push("This email uses an uncommon domain ending. Check that it matches the company’s official website.");
  }
  if (notes.length === 0) notes.push("Check that this email domain matches the company's real website.");
  return { kind: "email", value: raw, verdict: VERDICTS[level], notes };
}

function checkLink(raw: string): Entity {
  const notes: string[] = [];
  let level = 0;
  const set = (n: number) => (level = Math.max(level, n));
  let host = raw.toLowerCase();
  try {
    host = new URL(/^https?:\/\//i.test(raw) ? raw : "http://" + raw).hostname.toLowerCase().replace(/^www\./, "");
  } catch {}

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    set(2);
    notes.push("This link is a bare number address, not a company name.");
  }
  if (SHORTENERS.includes(host)) {
    set(1);
    notes.push("A shortened link hides where it really goes.");
  }
  if (CHAT_LINKS.includes(host)) {
    set(1);
    notes.push("This is a chat link, not a company website.");
  }
  if (/^http:\/\//i.test(raw)) {
    set(1);
    notes.push("The link is not secure (http, not https).");
  }
  if (BAD_TLD.test(host)) {
    set(1);
    notes.push("This website uses an uncommon domain ending. That alone does not show it is fake; verify it independently.");
  }
  if (/(gov|nic)/.test(host) && !/\.(gov|nic)\.in$/.test(host)) {
    set(2);
    notes.push("The name looks like a government site but it is not one. Real government sites end in .gov.in or .nic.in.");
  }
  if ((host.match(/-/g) ?? []).length >= 2) {
    set(1);
    notes.push("The name has many hyphens, a common trick in fake sites.");
  }
  notes.push("Scammers can build a real-looking site in an hour. Check how old the website is.");
  return { kind: "link", value: raw, verdict: VERDICTS[level], notes };
}

export function extractEntities(text: string): Entity[] {
  const out: Entity[] = [];
  const seen = new Set<string>();
  const add = (e: Entity) => {
    const key = e.kind + e.value.toLowerCase();
    if (!seen.has(key) && out.length < 8) {
      seen.add(key);
      out.push(e);
    }
  };

  let rest = text;
  const take = (re: RegExp, fn: (m: string) => void) => {
    rest = rest.replace(re, (m) => {
      fn(m);
      return " ";
    });
  };

  take(new RegExp(`\\b[\\w.\\-]{2,}@(?:${UPI_HANDLES})\\b`, "gi"), (m) => add(checkUpi(m)));
  take(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, (m) => add(checkEmail(m)));
  take(/\b(?:https?:\/\/|www\.)[^\s)>,"']+/gi, (m) => add(checkLink(m)));
  take(
    /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|in|co\.in|org|net|io|ai|app|xyz|top|click|info|online|site|shop|live|icu|vip|work)\b(?:\/[^\s)>,"']*)?/gi,
    (m) => add(checkLink(m))
  );
  take(
    /(?<!\d)(?:(?:\+|00)?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)|(?<![\d+])\+(?!91)\d{1,3}[\s-]?\d[\d\s-]{7,12}\d(?!\d)/g,
    (m) => add(checkPhone(m))
  );

  return out;
}
