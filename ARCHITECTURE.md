# BriefReady architecture and decisions

## Request lifecycle

Browser → `POST /api/analyze` → Node HTTP API → optional Gemini request (server-side only) → local rule-based fallback on missing key/provider failure → evidence-checked JSON response → editable UI → `POST /api/briefs` → JSON persistence.

## Data integrity

- The untouched client request is stored in `originalRequest`.
- The AI response is filtered so Confirmed and Unclear quotes must be exact substrings of the request.
- Missing decisions use an explicit “Not mentioned in the request” quote marker.
- Unclear phrases are never silently promoted to confirmed facts.
- Human review remains required before delivery or implementation.

## Known limitations

- The local fallback is keyword/rule based and cannot understand every domain or nuance.
- Contradiction detection is basic; a future version should add structured contradiction tests.
- No self-learning model or past-project retrieval loop is implemented in this MVP.
- JSON persistence is suitable for a single-instance demo, not concurrent multi-instance production.
- Sign-in is a demo entry screen, not real authentication.
