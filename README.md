# 🛡️ OfferShield

**Spot a fake job or internship offer before any money or data is lost.**

Live app: https://offershield-ruddy.vercel.app/
Built for PromptWars x Quad Bengaluru (Hack2Skill, Google for Developers, Quad AI). Theme: Fraud Shield, fighting AI-powered scams.

## The problem
Job and internship scams in India no longer look like scams. A real-looking company sends an "offer" with a PAN, CIN, website and LinkedIn page, promises a high stipend, says the program is "government supported", then asks for a "paid training" fee. The victim is usually a student or first-time job seeker who is scared of losing the chance.

## Stage we chose: the approach
OfferShield works at the first stage of the scam cycle, before any money moves. It also catches the hook: pressure, secrecy, threats and fake proof.

## Who it is for
Non-tech-savvy users: students, first-time job seekers and their parents. So the app uses plain English, a one-glance verdict, big buttons, and a red "Paid? Call 1930" button on every screen.

## What it does
1. Paste a message, upload a screenshot or poster, or paste just a phone number, link, email or UPI ID.
2. Get a verdict: 🔴 High risk, 🟠 Suspicious, or 🟢 No clear red flags.
3. See each red flag with a one-line reason and the exact words that triggered it.
4. See every phone number, link, email and UPI ID found in the message, each with notes and one-tap scam-report searches.
5. Get questions to ask the sender, safe next steps, and a Safety guide (what to demand in writing, what to do if you already paid).

## How it works
Two layers, so the result does not depend on the AI alone:

- **Rule engine (`lib/rules.ts`)**: fast, deterministic checks for fees and "paid training", fake "original price" or scholarship claims, "government supported" claims, selection without an interview, vague "top MNC" claims, unrealistic fresher stipends, onsite offers handled online, urgency, secrecy and threats, requests for OTP, PIN or card details, early requests for ID or bank details, unpaid or underpaid work, and inconsistent PAN or CIN formats.
- **Entity checks (`lib/entities.ts`)**: finds phone numbers, links, emails and UPI IDs and flags foreign numbers, free-mail "HR" addresses, shortened or fake-government links, cheap domain types and UPI payment requests.
- **Gemini (`app/api/analyze/route.ts`)**: reads screenshots, adds flags the rules miss, and writes the explanation in simple language.

Safety choices:
- The final verdict is the more cautious of the rules and the AI. But the AI alone cannot give "High risk" without at least one rule flag as evidence, which cuts false alarms.
- If Gemini is down, the rule engine still returns a full result.
- Greetings and very short text are not judged.
- A PAN, CIN, website or LinkedIn page is never treated as proof, because scammers copy them from real companies.

## Honest limits
- There is no public database of scam numbers, so we do not claim a number is safe. We check what the text shows and link to scam-report searches and the official reporting portals.
- We never say a named company is a fraud. We say the message matches known scam patterns.
- OfferShield does not save messages in a database.

## Tech
Next.js, TypeScript, Tailwind CSS, Google Gemini API, deployed on Vercel.

## Run locally
```bash
npm install
```
Create `.env.local` with:
```
GEMINI_API_KEY=your_key_here
```
Then:
```bash
npm run dev
```

## If you already paid
Call **1930** (National Cyber Crime Helpline) or report at https://cybercrime.gov.in/