# Kreddo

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
- Checks and reminders are in-app only. There is no bureau integration, bank transfer, external AI call or guaranteed score change.

## Optional cloud setup

Run supabase.sql once in a fresh Supabase project. Enable email magic links and set the site URL to your app origin. Copy .env.example to .env and set both values with the project URL and public publishable key. Never use a service role key. Rebuild and restart. For a Node host install dev dependencies for the build and tsx runtime, configure both variables at build and runtime, and supply PORT. Verify email redirects and cross-user isolation before use. Cloud mode requires separate testing. The prototype uses last-write-wins saves. Before public use add rate limits, retention controls, concurrency handling and a privacy review.

## Verify

Run `npm test` for engine checks. With the local server running and Microsoft Edge installed, run `node smoke.mjs` for responsive screenshots and browser checks or `node walkthrough.mjs` to regenerate the video.

## Product rationale

[Sure](https://www.sure.financial/) focuses on borrowing costs. [CRED](https://cred.club/terms) describes bill reminders. Kreddo connects those two concerns by showing the cash trade-off before a payment. [CIBIL guidance](https://www.cibil.com/faq-brochure) informed the focus on timely payments, lower utilisation, applications and checking reports for errors.
