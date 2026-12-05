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
  const [tab, setTab] = useState<"check" | "result" | "guide">("check");
  const [section, setSection] = useState<"flags" | "contacts" | "steps">("flags");

  function go(t: "check" | "result" | "guide") {
    setTab(t);
    window.scrollTo(0, 0);
  }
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
      setSection("flags");
      go("result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const allFlags = result ? [...result.flags, ...result.aiFlags] : [];

    const checks = result?.checks ?? [];

  return (
    <div className="min-h-screen bg-indigo-50 text-slate-900">
      <header className="sticky top-0 z-10 bg-indigo-700 text-white shadow">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <span className="text-xl font-bold">🛡️ OfferShield</span>
          <a href="tel:1930" className="rounded-full bg-red-600 px-3 py-1.5 text-sm font-semibold text-white">
            🆘 Paid? Call 1930
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pb-28 pt-5">
        {tab === "check" && (
          <section>
            <h1 className="text-2xl font-bold">Is this offer real?</h1>
            <p className="mt-1 text-slate-600">
              Paste a job or internship message, a phone number, a link or a UPI ID. We check it before you pay anything.
            </p>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={7}
              placeholder="Paste the message, email or WhatsApp text here..."
              className="mt-4 w-full rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-900"
            />

            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2">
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
              className="mt-4 w-full rounded-xl bg-indigo-600 py-4 text-lg font-semibold text-white disabled:opacity-40"
            >
              {loading ? (
                    <span className="flex items-center justify-center gap-3">
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Checking the offer...
                    </span>
                  ) : (
                    "Check this offer"
                  )}
            </button>

            {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
          </section>
        )}

        {tab === "result" && result && (
          <section>
            <div className={`rounded-2xl border p-5 ${VERDICT[result.level].box}`}>
              <p className="text-2xl font-bold leading-snug">{VERDICT[result.level].label}</p>
              {result.summary && <p className="mt-2 text-lg">{result.summary}</p>}
              {!result.aiAvailable && (
                <p className="mt-2 text-sm">
                  AI explanation is unavailable right now. This result is from our scam-pattern checks.
                </p>
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-200 p-1 text-sm font-semibold">
              {(
                [
                  ["flags", `Red flags (${allFlags.length})`],
                  ["contacts", `Contacts (${checks.length})`],
                  ["steps", "What to do"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setSection(id)}
                  className={`rounded-lg px-2 py-2 ${section === id ? "bg-indigo-600 text-white shadow" : "text-slate-600"}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-4">
              {section === "flags" &&
                (allFlags.length === 0 ? (
                  <p className="rounded-xl bg-white p-4 text-slate-700">
                    No red flags found in the text. Still verify the company before you share anything.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {allFlags.map((f, i) => (
                      <li key={i} className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="font-semibold">⚠️ {f.title}</p>
                        <p className="mt-1 text-slate-700">{f.why}</p>
                        {f.evidence && (
                          <p className="mt-1 text-sm text-slate-500">Found in your text: “{f.evidence}”</p>
                        )}
                      </li>
                    ))}
                  </ul>
                ))}

              {section === "contacts" &&
                (checks.length === 0 ? (
                  <p className="rounded-xl bg-white p-4 text-slate-700">
                    No phone numbers, links, emails or UPI IDs found in this message.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {checks.map((c, i) => (
                      <li key={i} className="rounded-xl border border-slate-200 bg-white p-4">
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
                              className="rounded-lg bg-indigo-600 px-3 py-2 text-white"
                            >
                              {l.label}
                            </a>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                ))}

              {section === "steps" && (
                <div className="space-y-5">
                  {result.nextSteps.length === 0 && result.questionsToAsk.length === 0 && (
                    <p className="rounded-xl bg-white p-4 text-slate-700">
                      Do not pay or share any code or ID. Open the safety guide to see what to ask for in writing.
                    </p>
                  )}
                  {result.nextSteps.length > 0 && (
                    <div>
                      <h2 className="text-lg font-bold">What to do now</h2>
                      <ul className="mt-2 list-disc space-y-1 pl-5">
                        {result.nextSteps.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.questionsToAsk.length > 0 && (
                    <div>
                      <h2 className="text-lg font-bold">Ask them these questions</h2>
                      <ul className="mt-2 list-disc space-y-1 pl-5">
                        {result.questionsToAsk.map((q, i) => (
                          <li key={i}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <button
                    onClick={() => go("guide")}
                    className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white"
                  >
                    Open the safety guide
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                setText("");
                setImage(null);
                setResult(null);
                setError("");
                go("check");
              }}
              className="mt-6 w-full rounded-xl border border-slate-300 bg-white py-3 font-semibold"
            >
              Check another offer
            </button>
          </section>
        )}

        {tab === "guide" && (
          <section className="space-y-3">
            <h1 className="text-2xl font-bold">Safety guide</h1>

            <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-red-900">
              <p className="text-lg font-bold">Already paid or shared your details?</p>
              <p className="mt-1">Call 1930 right away. Reporting quickly gives the best chance of stopping the money.</p>
              <div className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
                <a href="tel:1930" className="rounded-lg bg-red-600 px-4 py-2 text-white">
                  Call 1930
                </a>
                <a
                  href="https://cybercrime.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-red-600 px-4 py-2"
                >
                  Report online
                </a>
              </div>
            </div>

            <details open className="rounded-xl border border-slate-200 bg-white p-4">
              <summary className="cursor-pointer text-lg font-bold">Before you pay anything</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Get a signed offer letter with the stipend amount, payment date, work hours and duration.</li>
                <li>Ask for refund terms for any fee. A genuine employer charges no fee at all.</li>
                <li>Look for a company email like name@company.com, not Gmail or WhatsApp only.</li>
                <li>Check the company name, status and registered address on the MCA website.</li>
                <li>Visit the office in person, with someone you trust, before you pay.</li>
              </ul>
              <p className="mt-2 text-sm text-slate-600">
                A PAN, CIN, website or LinkedIn page is not proof. Scammers copy these from real companies.
              </p>
            </details>

            <details className="rounded-xl border border-slate-200 bg-white p-4">
              <summary className="cursor-pointer text-lg font-bold">If you already paid</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Tell your bank right away and ask them to block or dispute the payment.</li>
                <li>Keep screenshots, receipts, chats and phone numbers as proof.</li>
                <li>Do not pay more to "get your money back". That is a second scam.</li>
                <li>Tell a family member or friend. You are not alone, and this happens to many people.</li>
              </ul>
            </details>

            <details className="rounded-xl border border-slate-200 bg-white p-4">
              <summary className="cursor-pointer text-lg font-bold">Check a company online</summary>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Type the company name"
                className="mt-3 w-full rounded-lg border border-slate-300 bg-white p-2 text-slate-900"
              />
              {company.trim() && (
                <div className="mt-2 flex flex-wrap gap-2 text-sm">
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(company.trim() + " scam complaints")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-indigo-600 px-3 py-2 text-white"
                  >
                    Search scam reports
                  </a>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(company.trim() + " office")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-indigo-600 px-3 py-2 text-white"
                  >
                    See office on Maps
                  </a>
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(company.trim() + " internship reviews")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-indigo-600 px-3 py-2 text-white"
                  >
                    Read reviews
                  </a>
                </div>
              )}
            </details>
          </section>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-xl grid-cols-3">
          {(
            [
              ["check", "🔍", "Check"],
              ["result", "📋", "Result"],
              ["guide", "🛡️", "Safety guide"],
            ] as const
          ).map(([id, icon, label]) => (
            <button
              key={id}
              onClick={() => go(id)}
              disabled={id === "result" && !result}
              className={`flex flex-col items-center border-t-2 py-2 text-xs font-semibold disabled:opacity-30 ${
                tab === id ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500"
              }`}
            >
              <span className="text-xl">{icon}</span>
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}