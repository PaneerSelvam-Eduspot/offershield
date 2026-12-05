"use client";

import { useState } from "react";

type Level = "high" | "suspicious" | "ok";

interface Flag {
  title: string;
  why: string;
  evidence?: string;
}

interface Result {
  level: Level;
  summary: string | null;
  flags: Flag[];
  aiFlags: Flag[];
  questionsToAsk: string[];
  nextSteps: string[];
  aiAvailable: boolean;
}

const VERDICT: Record<Level, { label: string; box: string }> = {
  high: { label: "🔴 High risk: this is very likely a scam", box: "bg-red-50 border-red-300 text-red-900" },
  suspicious: { label: "🟠 Suspicious: be careful", box: "bg-orange-50 border-orange-300 text-orange-900" },
  ok: { label: "🟢 No clear red flags, but still verify", box: "bg-green-50 border-green-300 text-green-900" },
};

const EXAMPLE =
  "Congratulations! You are selected for internship. Stipend 15000-20000. Government supported program, top MNC professionals teach. Original price 20000 but you got scholarship. First month paid training Rs 4500. Onsite but contact on WhatsApp.";

export default function Home() {
  const [text, setText] = useState("");
  const [image, setImage] = useState<{ data: string; mimeType: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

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
              <h2 className="text-lg font-bold">Verify and report</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Check the company on the MCA website and find its office on Google Maps.</li>
                <li>Real internships are listed on official portals, never behind a fee.</li>
                <li>Already paid? Call <b>1930</b> now or report at <b>cybercrime.gov.in</b>.</li>
              </ul>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}