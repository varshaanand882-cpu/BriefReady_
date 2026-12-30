# BriefReady — IdeaForge

A lightweight project-brief workspace built for the BriefReady Round 2 MVP. It turns one pasted client request into an evidence-linked first-pass analysis, then lets the user edit and save a structured brief.

## Run locally (Windows)

1. Install Node.js 18 or newer from https://nodejs.org/ (LTS is recommended).
2. Extract this ZIP.
3. Open the extracted `BriefReady` folder in VS Code.
4. Open **Terminal → New Terminal**.
5. Run:

```bash
npm start
```

6. Open `http://localhost:3000` in Chrome or Edge.
7. Click **Access Judge Preview**. No account or API key is needed for the core demo.

## Optional AI API

The app works without an API key using its local rule-based fallback. To enable Gemini analysis:

1. Copy `.env.example` to `.env`.
2. Add your key after `GEMINI_API_KEY=`.
3. Keep `.env` private; never commit it to GitHub.
4. Restart the server. The server reads the key from the environment.

For Render, add `GEMINI_API_KEY` and optionally `GEMINI_MODEL` under the service's Environment settings. Start command: `npm start`. No build command is required. The server listens on Render's `PORT` automatically.

## What works

- Judge Preview entry without login.
- Dashboard counts from saved briefs (no fabricated sample statistics).
- Paste request, run local/optional AI analysis, and review Confirmed / Unclear / Missing.
- Exact source quote checks on AI-returned confirmed/unclear items.
- Vague-term flags and a first-pass missing-decision checklist.
- Editable brief overview/title, deliverables checklist, questions and status.
- Save/open/delete briefs, search, reports, copy brief, browser print-to-PDF.
- Responsive navigation, profile menu, notifications, help and settings.
- Health endpoint: `/api/health`.

## Important product guardrails / limitations

- Analysis is a first-pass assistant, not client approval. Review all results before work begins.
- Confirmed and unclear quotes must be exact substrings of the original request. Missing items are explicitly marked as not mentioned.
- The local fallback uses transparent keyword/rule matching. It can miss context, nuanced wording, and contradictions. Do not present it as a trained model.
- The Round 1 plan describes a future self-learning retrieval loop. This MVP does not claim to implement self-learning; persistent outcome feedback and retrieval are future work.
- Data is stored in `data/briefs.json` on the server. For a single-instance demo this is simple and adequate; use a database before multi-instance/production deployment.
- The sign-in screen is a visual entry screen; Judge Preview is intentionally passwordless. It is not production authentication.
- Template selection is a presentation preference only; it does not alter extracted facts.

## Architecture

- Frontend: vanilla HTML, CSS and JavaScript (no frontend build step).
- Backend: Node.js built-in HTTP server and JSON API.
- AI: optional Gemini `generateContent` call from the backend; deterministic local fallback when no key/network/model response is available.
- Persistence: JSON file storage for this MVP.

## API

- `GET /api/health`
- `POST /api/analyze` with `{ "request": "..." }`
- `GET /api/briefs`
- `POST /api/briefs` to create/update a brief
- `GET /api/briefs/:id`
- `DELETE /api/briefs/:id`

## Test

```bash
npm test
```

## Round 1 alignment

The workflow follows the Round 1 plan: paste one original request; extract and cite wording; classify Confirmed / Unclear / Missing; flag vague terms; generate an editable brief, checklist and prioritised client questions. Planned future improvements include interactive quote highlighting, self-learning risk alerts and expanded reliability/accessibility testing. The current MVP provides source-phrase links and basic safeguards, but does not claim the full future learning loop.
