# Kreddo

[Open the live demo](https://shahiil.github.io/Kreddo/) · [Interview notes](Interview.md)

**Can Aarav afford an extra ₹18,000 card payment today?** His full budget suggests yes. His next bill arrives before his salary. Open **Payday planner** to see why only ₹3,500 fits today and ₹14,500 could fit after payday.

![Kreddo overview](dashboard.png)

## Try the decision

1. Move payday past the second bill. Watch the planner flag the shortfall. Bills on payday clear before the deposit in this conservative scenario.
2. Simulate today’s payment. Compare the utilisation change against a new loan EMI.
3. Ask Kreddo which bill is due first. [MiniLM](https://huggingface.co/Xenova/all-MiniLM-L6-v2) runs through Transformers.js and ONNX Runtime in the browser. The first question downloads the runtime and model. Cosine similarity selects one of seven topics from 21 examples. The 0.39 threshold is a heuristic and topic matching can be wrong. Answers use local calculations and preset text.
4. Open Payments and download calendar reminders. Each unpaid future or current bill gets a generic event and a one-day reminder. Import the file into a calendar that supports alarms.

## Walkthrough


A credit planner for Indian borrowers balancing credit card repayments and upcoming EMIs. Watch [the captioned walkthrough](Kreddo.mp4) or run the app with fictional data.

## Run locally

Use Node.js 22.14 or a newer compatible LTS release. From the extracted project directory run `npm ci` and then `npm run dev`. Open http://127.0.0.1:5173 with the terminal running. For a compiled build run `npm run build` then `npm start`. Use one server at a time. A Node SQLite experimental warning is expected on Node 22.

Select **Edit profile → Start fresh** for a blank profile. **Restore demo** replaces the current profile. The local demo uses a random browser token and an unencrypted SQLite database. Use synthetic values only. Clearing browser storage loses access to the previous local profile.

## Design

```mermaid
flowchart LR
  UI[React and Tailwind] --> Engine[TypeScript scenario calculations]
  UI -->|GET and PUT /api/profile| API[Express and Zod]
  API -->|Local| SQLite[(SQLite)]
  API -->|Cloud| Auth[Supabase Auth]
  Auth --> DB[(Postgres with row level security)]
```

The simulator runs locally without saving hypothetical edits. The server validates saved profiles. Whole rupees and Indian dates keep the example predictable. Each month shows the latest entered score. All listed bills belong to one user-managed budget period. Paid bills remain spent until removed. The user updates card balances separately. Income is contextual. The user supplies the budget after essentials.

- Utilisation equals remaining card debt divided by remaining limits. No limit means no ratio.
- The example goal uses 30% of the limit rounded down to whole rupees. This is a planning choice. The score bands are illustrative.
- Cash remaining equals budget less all listed bills, new EMI and extra payment. Negative values trigger a shortfall warning.
- Report checks are manual. Calendar export is optional. There is no bureau integration, bank transfer, external AI call or guaranteed score change.

## Hosted demo

The public gh-pages build runs without the Express server. It stores a fictional profile in localStorage on a shared github.io origin. Do not enter sensitive information. The local Node app uses Express and SQLite. When Supabase variables are set, the hosted browser accesses Postgres using the user session and row policies. The local app routes those requests through Express.

## Optional cloud setup

Run supabase.sql once in a fresh Supabase project. Enable email magic links and set the site URL to your app origin. Copy .env.example to .env and set both values with the project URL and public publishable key. Never use a service role key. Rebuild and restart. For a Node host install dev dependencies for the build and tsx runtime, configure both variables at build and runtime, and supply PORT. Verify email redirects and cross-user isolation before use. Cloud mode requires separate testing. The prototype uses last-write-wins saves. Before public use add rate limits, retention controls, concurrency handling and a privacy review.

## Verify

Run `npm test` for engine checks. With the local server running and Microsoft Edge installed, run `node verify.mjs` to test the AI and planner, `node smoke.mjs` for responsive screenshots and browser checks or `node walkthrough.mjs` to regenerate the video.

## Product rationale

[Sure](https://www.sure.financial/) focuses on borrowing costs. [CRED](https://cred.club/terms) describes bill reminders. Kreddo connects those two concerns by showing the cash trade-off before a payment. [CIBIL guidance](https://www.cibil.com/faq-brochure) informed the focus on timely payments, lower utilisation, applications and checking reports for errors.


