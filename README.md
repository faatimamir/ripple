# Ripple

Ripple is a personal change-intelligence agent. Describe what you care about, let it discover relevant public sources, and get evidence-backed reports when those sources change.

## What works

- Supabase passwordless authentication and per-user row-level security.
- Natural-language watch creation with optional manually supplied URLs.
- Gemini + Google Search source discovery, with grounded source URLs.
- Public website and RSS/Atom page fetching, content extraction and SHA-256 snapshots.
- Change analysis with Gemini, evidence excerpts and relevance/importance labels.
- Per-watch source list, scan history, pause/resume and manual scans.
- Update feed and unread/read notification state.
- Daily Vercel Cron scan endpoint, protected by `CRON_SECRET`.

## Stack

Next.js App Router, Supabase Auth/Postgres, Gemini (`@google/genai`), Cheerio and Vercel Cron.

## Environment

Copy `.env.example` to `.env.local`:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for scheduled scans |
| `GEMINI_API_KEY` | Gemini API key |
| `GEMINI_MODEL` | Optional model override |
| `CRON_SECRET` | Random secret for the scheduled scan route |
| `NEXT_PUBLIC_APP_URL` | Public app URL |

Never expose `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` or `CRON_SECRET) to the browser.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

The initial schema is in `supabase/migrations/0001_ripple_init.sql`. It has already been applied to the connected Ripple Supabase project. For a fresh project, run that migration in the Supabase SQL editor.

## Monitoring behaviour

The first scan stores a baseline snapshot. Ripple creates an update only when a later scan produces a different content hash. Gemini compares the previous and current extracted text and writes a short, evidence-linked summary. A failed source is recorded on the source and scan run; it does not stop other sources from being checked.

The scheduled route is `GET /api/cron/scan` and expects `Authorization: Bearer <CRON_SECRET>`. Vercel Cron is configured for one daily run. The route processes up to 10 active watches per invocation.

## Security notes

- All user-facing reads and writes use the signed-in Supabase session and RLS.
- The service-role client is used only by authenticated manual-scan flows after ownership is checked, and by the cron route after its secret is verified.
- The fetcher rejects non-HTTP(S), local/private IPs and redirects to private hosts; it caps responses at 2 MB and extracted text at 30,000 characters.
- Only public web pages are monitored. The app does not attempt to log in to sites or bypass access controls.

\n## Bring your own AI provider\n\nRipple uses your own provider API key for source suggestions and change analysis. Open **Dashboard → AI providers** to connect OpenAI, Anthropic/Claude, Google Gemini, Mistral, OpenRouter, DeepSeek, Groq, xAI, Together AI, Fireworks, Cerebras, Ollama, or a custom OpenAI-compatible endpoint. Test the key to load the provider's available models. Choosing a model is optional; Ripple uses the provider's configured default when none is selected.\n\nProvider keys are encrypted with AES-256-GCM before they are stored. Configure `PROVIDER_ENCRYPTION_KEY` as a private server environment variable (generate one with `python -c "import secrets; print(secrets.token_urlsafe(48))"`). Never expose it through a `NEXT_PUBLIC_` variable.\n