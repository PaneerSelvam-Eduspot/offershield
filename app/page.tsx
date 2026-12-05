"use client";

import { useState } from "react";

type Level = "high" | "suspicious" | "ok";

interface Flag {
  title: string;
  why: string;
  evidence?: string;
}

interface Check {
  kind: "phone" | "link" | "email" | "upi";
  value: string;
  verdict: "risky" | "caution" | "info";
  notes: string[];
}

function checkLinks(c: Check): { label: string; href: string }[] {
  const s = (t: string) => "https://www.google.com/search?q=" + encodeURIComponent(t);
  if (c.kind === "phone")
    return [
      { label: "Search scam reports", href: s(`"${c.value}" scam OR fraud`) },
      { label: "Report on Sanchar Saathi", href: "https://sancharsaathi.gov.in/" },
    ];
  if (c.kind === "link")
    return [
      { label: "Search scam reports", href: s(`${c.value} scam OR fake`) },
      { label: "Check website age", href: "https://lookup.icann.org/" },
    ];
  if (c.kind === "email") return [{ label: "Search scam reports", href: s(`"${c.value}" scam OR fake`) }];
  return [{ label: "Report fraud", href: "https://cybercrime.gov.in/" }];
}

interface Result {
  level: Level;
  summary: string | null;
  flags: Flag[];
  aiFlags: Flag[];
  questionsToAsk: string[];
  nextSteps: string[];
  aiAvailable: boolean;
  checks?: Check[];
}

const VERDICT: Record<Level, { label: string; box: string }> = {
  high: { label: "🔴 High risk: this is very likely a scam", box: "bg-red-50 border-red-300 text-red-900" },
  suspicious: { label: "🟠 Suspicious: be careful", box: "bg-orange-50 border-orange-300 text-orange-900" },
  ok: { label: "🟢 No clear red flags, but still verify", box: "bg-green-50 border-green-300 text-green-900" },
};

const EXAMPLE =
  "Congratulations! You are selected for internship. Stipend 15000-20000. Government supported program, top MNC professionals teach. Original price 20000 but you got scholarship. First month paid training Rs 4500.Onsite but contact on WhatsApp. HR: +91 98765 43210, apply at sunrise-careers.xyz, pay to sunrise@okaxis.";

export default function Home() {
  const [text, setText] = useState("");
  const [image, setImage] = useState<{ data: string; mimeType: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [company, setCompany] = useState("");

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError("Image is too big. Please use one under 3 MB, or paste the text.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result).split(",")[1];
      setImage({ data, mimeType: file.type, name: file.name });
      setError("");
    };
    reader.readAsDataURL(file);
  }

  async function check() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, image: image ? { data: image.data, mimeType: image.mimeType } : undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Something went wrong");
      setResult(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const allFlags = result ? [...result.flags, ...result.aiFlags] : [];

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-xl px-4 py-6">
        <h1 className="text-3xl font-bold">🛡️ OfferShield</h1>
        <p className="mt-1 text-slate-600">
          Got a job or internship offer that feels odd? Paste it here. We check it before you pay anything.
        </p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder="Paste the message, email or WhatsApp text here..."
          className="mt-4 w-full rounded-lg border border-slate-300 bg-white p-3 text-base text-slate-900"
        />

        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
          <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-2">
            📷 Upload screenshot or poster
            <input type="file" accept="image/*" onChange={onFile} className="hidden" />
          </label>
          {image && <span className="text-slate-600">{image.name}</span>}
          <button type="button" onClick={() => setText(EXAMPLE)} className="text-blue-700 underline">
            Try an example
          </button>
        </div>

        <button
          onClick={check}
          disabled={loading || (!text.trim() && !image)}
          className="mt-4 w-full rounded-lg bg-slate-900 py-3 text-lg font-semibold text-white disabled:opacity-40"
        >
          {loading ? "Checking..." : "Check this offer"}
        </button>

        {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}

        {result && (
          <section className="mt-6 space-y-5">
            <div className={`rounded-lg border p-4 ${VERDICT[result.level].box}`}>
              <p className="text-xl font-bold">{VERDICT[result.level].label}</p>
              {result.summary && <p className="mt-2">{result.summary}</p>}
              {!result.aiAvailable && (
                <p className="mt-2 text-sm">AI explanation is unavailable right now. This result is from our scam-pattern checks.</p>
              )}
            </div>

            {allFlags.length > 0 && (
              <div>
                <h2 className="text-lg font-bold">Red flags we found</h2>
                <ul className="mt-2 space-y-2">
                  {allFlags.map((f, i) => (
                    <li key={i} className="rounded-lg border border-slate-200 p-3">
                      <p className="font-semibold">⚠️ {f.title}</p>
                      <p className="text-slate-700">{f.why}</p>
                      {f.evidence && <p className="mt-1 text-sm text-slate-500">Found in your text: “{f.evidence}”</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.checks && result.checks.length > 0 && (
              <div>
                <h2 className="text-lg font-bold">Numbers and links we found</h2>
                <ul className="mt-2 space-y-2">
                  {result.checks.map((c, i) => (
                    <li key={i} className="rounded-lg border border-slate-200 p-3">
                      <p className="break-all font-semibold">
                        {c.verdict === "risky" ? "🔴" : c.verdict === "caution" ? "🟠" : "🔎"} {c.value}
                      </p>
                      <ul className="mt-1 list-disc pl-5 text-slate-700">
                        {c.notes.map((n, j) => (
                          <li key={j}>{n}</li>
                        ))}
                      </ul>
                      <div className="mt-2 flex flex-wrap gap-2 text-sm">
                        {checkLinks(c).map((l) => (
                          <a
                            key={l.href}
                            href={l.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-slate-900 px-3 py-2 text-white"
                          >
                            {l.label}
                          </a>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.questionsToAsk.length > 0 && (
              <div>
                <h2 className="text-lg font-bold">Ask them these questions</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {result.questionsToAsk.map((q, i) => <li key={i}>{q}</li>)}
                </ul>
              </div>
            )}

            {result.nextSteps.length > 0 && (
              <div>
                <h2 className="text-lg font-bold">What to do now</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {result.nextSteps.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}

            <div className="rounded-lg bg-slate-100 p-4">
              <h2 className="text-lg font-bold">Before you pay anything, get this in writing</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>A signed offer letter with the stipend amount, payment date, work hours and duration.</li>
                <li>Refund terms for any fee. A genuine employer charges no fee at all.</li>
                <li>A company email like name@company.com, not Gmail or WhatsApp only.</li>
                <li>Search the company name with the words <b>scam</b> or <b>complaints</b> on Google.</li>
                <li>Check the company name, status and registered address on the MCA website. The address should match the office they gave you.</li>
                <li>Visit the office in person, with someone you trust, before you pay.</li>
              </ul>
              <p className="mt-2 text-sm text-slate-600">
                 A PAN, CIN, website or LinkedIn page is not proof. Scammers copy these from real companies.
              </p>
              <div className="mt-3">
                <label className="block text-sm font-semibold">Check the company online</label>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Type the company name"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-slate-900"
                />
                {company.trim() && (
                  <div className="mt-2 flex flex-wrap gap-2 text-sm">
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(company.trim() + " scam complaints")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-slate-900 px-3 py-2 text-white"
                    >
                      Search scam reports
                    </a>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(company.trim() + " office")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-slate-900 px-3 py-2 text-white"
                    >
                      See office on Maps
                    </a>
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(company.trim() + " internship reviews")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-slate-900 px-3 py-2 text-white"
                    >
                      Read reviews
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
              <h2 className="text-lg font-bold">Already paid or shared your details?</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Call <b>1930</b> now. Reporting quickly gives the best chance of stopping the money.</li>
                <li>Also report at <b>cybercrime.gov.in</b>.</li>
                <li>Tell your bank right away and ask them to block or dispute the payment.</li>
                <li>Keep screenshots, receipts, chats and phone numbers as proof.</li>
                <li>Do not pay more to "get your money back". That is a second scam.</li>
                <li>Tell a family member or friend. You are not alone, and this happens to many people.</li>
              </ul>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}