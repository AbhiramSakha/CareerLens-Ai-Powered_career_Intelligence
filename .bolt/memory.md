# Project memory

## Product intent & audience

- **CareerLens** — an AI-assisted career platform: resume analysis, job matching with transparent score breakdowns, skill gap analysis, learning roadmaps with progress tracking, AI-feedback interview practice, application tracker, analytics, profile, settings.
- Built on Supabase (auth, DB, edge functions) instead of the originally requested Python/MongoDB — user was informed.
- Trust/ethics matters: match scores are deterministic text-similarity, explicitly framed as resume-to-job alignment, not hiring probability.
- Per-account data isolation; all data stored server-side.

## Brand personality & voice

- Honest, transparent product copy (e.g., explaining what scores do and don't measure).
- Production-quality, fully featured expectations.

## Visual design & UX direction

- Vite + React (JSX), Tailwind CSS, lucide-react icons; no extra UI/icon packages.
- AI failures must degrade gracefully: save user input (resume text, answers) even when AI service is down; deterministic scores still render.
- Error messaging should be specific and recovery-oriented (configuration vs rate-limit vs provider outage vs model issues).
- Auth pages use React form events; profile page shows email as read-only sourced from the signed-in user (not a DB column).

## Decisions, constraints & rationale

- Supabase edge function `ai-service` hosts Gemini calls; API key stays server-side, never in browser.
- `verify_jwt = false` on `ai-service` so CORS preflight (which carries no token) passes.
- Edge function deploys can be deduped by the tool ("no changes"); touch/mutate source to force redeploy when config-only changes must ship.
- Match scores: deterministic text-similarity, never AI-invented.
- `ai-service` upgraded (2025): no longer pinned to `gemini-2.0-flash` (whose unavailability caused generic 500s). Now uses current Gemini Flash-Lite models with fallback chain, automatic retries for transient failures, graceful rate-limit handling, strict JSON-mode responses, and structured error responses distinguishing config/model/rate-limit/provider issues. Resume uploads remain saved when AI is unavailable.
- Supabase 500s from `ai-service` should first be triaged as upstream Gemini issues, not CORS (CORS is already fixed).
- Known limitation: "delete account" signs out immediately; actual data deletion is server-side and not instant.
- Ignore StackBlitz/webcontainer preload warnings (`fetch.worker.js` link preload) — environment noise, not app bugs.

## Open questions & assumptions

- Actual account/data deletion flow needs a server-side implementation eventually.
- Whether user wants migration path toward Python/MongoDB later is unresolved.
- Gemini key rotation/management assumed handled via Supabase config.
- Current Gemini Flash-Lite model names may age; fallback chain mitigates but periodic model refresh may be needed.