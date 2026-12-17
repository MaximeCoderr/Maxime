# LifePilot AI

**One calm place for code, cooking, money, life, and movement.**

LifePilot AI is a production-ready AI assistant with six focused modes, streaming chat,
private image uploads, voice input/output, a real guided movement timer, and a
safety-first prompt pipeline. It runs locally with zero database setup and deploys to
Vercel + Neon Postgres.

> **Local by default:** LifePilot answers with a model on your own PC through Ollama.
> No API key is required. Run `npm run local:ai` once; if you prefer not to run a local
> model, set `AI_PROVIDER="mock"` for clearly labeled demo answers.

> **Want Nemotron 3.5 Lightning (free)?** It runs on OpenRouter, so it needs a free
> OpenRouter key (`OPENROUTER_API_KEY`) and `AI_PROVIDER="nemotron"`. If its safety filter
> rejects a prompt, LifePilot automatically answers with your local model instead.

---

## What’s included

| Area | Details |
| --- | --- |
| Six modes | General, Code, Cook, Earn, Life, Move & Relax |
| Chat | Streaming replies, markdown + highlighted code, copy buttons, deep-answer toggle, regenerate, stop |
| History | Auto-titles, search across titles and messages, rename, delete, grouped by recency |
| Move & Relax | Six guided routines with a real countdown timer, pause/resume, step navigation, and safety notes |
| Inputs | Voice dictation (Web Speech API), image upload with client-side compression, private per-user image storage |
| Outputs | Read-aloud replies, English/Hindi/auto-detected language |
| Memory | Profile (name, goals, diet, coding/movement level, custom instructions) injected into prompts |
| Safety | Mode disclaimers, crisis-support responses, moderation, prompt-injection defenses, safe fallback |
| Account | Clerk auth, JSON data export, permanent account deletion |
| Ops | Rate limits, usage tracking, `/api/health`, structured error logging, security headers |

---

## Stack

- **Next.js 16.5.1** (App Router, Turbopack) and **React 19.3.1**
- **TypeScript 5**, **Tailwind CSS 4.3.3**
- **Clerk** for authentication
- **Drizzle ORM** with **PGlite** locally and **Neon Postgres** in production
- **Upstash Redis** rate limiting in production, with a Postgres fallback
- **AI provider layer**: local Ollama (no API key), Nemotron 3.5 Lightning via OpenRouter, OpenAI, Anthropic Claude, Google Gemini, and the deterministic demo provider
- **Vitest** (unit/integration), **Playwright** (end-to-end + axe accessibility), and a 120-question evaluation suite

---

## Quick start (local)

**Requirements:** Node.js 22.12+ and npm. A free Clerk application is needed for sign-in.

```bash
npm install
cp .env.example .env.local      # Windows PowerShell: Copy-Item .env.example .env.local
```

Fill in the Clerk keys in `.env.local`:

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

If you do not have a Clerk app yet, run `npx clerk@latest init` from the project root
and follow the prompts; it writes the keys for you.

Run the one-time local model setup (Windows). It installs Ollama under `D:\Ollama`,
stores models in `D:\ollama-models`, starts the server, and pulls `qwen2.5-coder:7b`
(~4.7 GB):

```bash
npm run local:ai
```

On macOS/Linux, install Ollama from <https://ollama.com> and run
`ollama pull qwen2.5-coder:7b` instead. The model stays on your machine; no API key is
required.

```bash
npm run dev
```

Open <http://localhost:3000>. No database setup is required: PGlite creates itself and
runs migrations on first use.

- Windows default data folder: `%LOCALAPPDATA%\lifepilot\pglite`
- macOS/Linux default: `~/.local/share/lifepilot/pglite`
- Override with `PGLITE_DATA_DIR=/absolute/path`

> **PowerShell tip:** if `npm run ...` is blocked by the execution policy, use
> `npm.cmd run ...` instead. All scripts work the same way.

### Local model (no API key)

The default `.env.example` uses:

```dotenv
AI_PROVIDER="ollama"
AI_MODEL="qwen2.5-coder:7b"
OLLAMA_BASE_URL="http://127.0.0.1:11434/v1"
```

`npm run local:ai` prepares everything. A few practical notes:

- **CPU-only machines:** 8B is usable but not instant. For faster replies, run
  `powershell -ExecutionPolicy Bypass -File scripts/setup-local-ai.ps1 -Model qwen2.5:3b`
  and set `AI_MODEL="qwen2.5:3b"`.
- **First answer:** the model loads on the first request (tens of seconds on CPU). It
  stays warm for 30 minutes after your last message.
- **Status:** open Settings → AI provider, or run
  `curl http://127.0.0.1:11434/api/tags`.
- **Offline:** if the local server is not running, chat shows a clear error. To use
  deterministic sample answers instead, set `AI_PROVIDER="mock"`.
- **macOS/Linux:** install Ollama from <https://ollama.com>, run
  `ollama pull qwen2.5-coder:7b`, and keep the same `OLLAMA_BASE_URL`.

The local model is text-only, so image uploads are explained rather than analyzed.

### Nemotron 3.5 Lightning (free)

Nemotron 3.5 Lightning is a 120B mixture-of-experts model, so it cannot run on a 16 GB
CPU laptop. The free build is hosted on OpenRouter:

1. Create a free key at <https://openrouter.ai/keys>.
2. Add it to `.env.local` and switch providers:

```dotenv
AI_PROVIDER="nemotron"
OPENROUTER_API_KEY="sk-or-..."
```

3. Restart `npm run dev`.

The app resolves the alias to `nvidia/nemotron-3.5-lightning:free`. Free models pass
through provider moderation: when a prompt is rejected with a message like
`input rejected by content safety screening`, LifePilot answers with your local model
and labels the reply "Answered locally". Set `LOCAL_FALLBACK_MODEL` to choose which local
model handles that fallback.

### Optional cloud providers

Cloud models are only needed for a hosted deployment or if you prefer them. Set one
provider and its key:

| Provider | `AI_PROVIDER` | Key variable | Default model | Images |
| --- | --- | --- | --- | --- |
| Local model | `ollama` | none | `qwen2.5-coder:7b` | No |
| Nemotron 3.5 Lightning | `nemotron` / `openrouter` | `OPENROUTER_API_KEY` | `nvidia/nemotron-3.5-lightning:free` | Yes |
| Google Gemini | `gemini` | `GEMINI_API_KEY` | `gemini-2.5-flash` | Yes |
| OpenAI | `openai` | `OPENAI_API_KEY` | `gpt-4.1-mini` | Yes |
| Anthropic | `anthropic` | `ANTHROPIC_API_KEY` | `claude-sonnet-4-5` | Yes |
| Demo | `mock` | none | `lifepilot-demo-v1` | No |

Optional overrides: `AI_MODEL`, `AI_DEEP_MODEL`, `AI_BASE_URL`, `AI_API_KEY` (generic),
`OLLAMA_BASE_URL`, `LOCAL_FALLBACK_MODEL`. If a cloud provider is selected but its key
is missing, the app falls back to demo mode and shows a warning instead of failing.

---

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk browser key |
| `CLERK_SECRET_KEY` | Yes | Clerk server key |
| `DATABASE_URL` | Production | Neon/Postgres connection string; empty = local PGlite |
| `DB_AUTO_MIGRATE` | No | `true` applies migrations at startup for hosted databases |
| `PGLITE_DATA_DIR` | No | Custom local PGlite folder |
| `AI_PROVIDER` | No | `ollama` (default), `nemotron`, `mock`, or another cloud provider |
| `AI_MODEL` / `OLLAMA_BASE_URL` | No | Local model name and server URL |
| `LOCAL_FALLBACK_MODEL` | No | Local model used when a cloud moderation filter rejects a prompt |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` / `OPENROUTER_API_KEY` | No | Only for optional cloud providers |
| `RATE_LIMIT_PER_MINUTE` | No | Chat limit per user (default `8`) |
| `RATE_LIMIT_PER_DAY` | No | Daily chat limit per user (default `100`) |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | Production | Distributed rate limiting |
| `MONITORING_WEBHOOK_URL` | No | Receives JSON for unhandled server errors |
| `NEXT_PUBLIC_APP_URL` | No | Canonical app URL used in metadata |

See [`.env.example`](.env.example) for the full annotated list, including upload and
output-size limits.

---

## Database

Local development uses an embedded Postgres (PGlite) and needs no server. Production
uses Neon over HTTP.

```bash
npm run db:generate   # after changing src/lib/db/schema.ts
npm run db:migrate    # apply migrations to DATABASE_URL
npm run db:studio     # inspect the hosted database
```

Migrations live in `drizzle/` and are committed. For hosted databases, either run
`npm run db:migrate` as a release step or set `DB_AUTO_MIGRATE="true"` (simpler, but
migration failures surface during a request instead of during deployment).

Uploaded images are compressed in the browser, validated by real file signature, and
stored as `bytea` behind an authenticated route. They are included in account deletion
and excluded from the JSON export (the export explains this).

---

## Authentication

Clerk protects `/chat`, `/settings`, and `/move` through `src/proxy.ts`, and every API
route re-checks the user before reading or writing data.

- Development instances show a **“Clerk is using development keys”** warning. This is
  expected locally and must be replaced by a production instance before launch.
- Clerk test emails (`name+clerk_test@example.com`) accept the code `424242` in
  development. The Playwright setup uses this to create a session.

---

## Testing and verification

```bash
npm run lint          # ESLint (React 19 rules included)
npm run typecheck     # tsc --noEmit
npm run test          # 86 Vitest unit/integration tests
npm run test:e2e      # Playwright: public pages, auth, chat, settings, timer, axe
npm run eval          # 120-question evaluation suite
npm run verify        # lint + typecheck + unit tests + production build
```

Current status: **86/86 unit tests, 20/20 end-to-end tests, 120/120 evaluation
questions, clean lint/typecheck, and a successful production build.**

The e2e suite signs up a fresh Clerk test user, uses a throwaway PGlite database in the
OS temp folder, and stores the session in `e2e/.auth/`. It needs valid **development**
Clerk keys; the Clerk testing token bypasses bot protection. Reports are written to
`playwright-report/`. The e2e server forces `AI_PROVIDER="mock"`, so tests never depend
on Ollama or a downloaded model.

> The evaluation suite exercises the deterministic demo provider. A real model’s output
> still needs human review; automated tests cannot guarantee factual accuracy.

---

## Monitoring and operations

- **`GET /api/health`** returns `200` with `{ status, database, ai, timestamp }`, or
  `503` when the database is unreachable or the configured local model server is offline.
  `ai.localAvailable` reports the local server state. Point an uptime monitor at it.
- **Structured errors:** `src/instrumentation.ts` logs every unhandled server error as
  one JSON line and optionally POSTs it to `MONITORING_WEBHOOK_URL`.
- **Usage:** `GET /api/usage` powers the in-app daily usage indicator.
- **Logs:** Vercel captures server logs automatically; no extra service is required.

---

## Deployment

The full step-by-step guide is in **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

Short version:

1. Create a Neon Postgres database and copy its connection string.
2. Create/claim a Clerk **production** instance and copy its keys.
3. Create an Upstash Redis database (recommended).
4. Choose an AI provider. The local model only runs on your PC, so a Vercel deployment
   needs a cloud provider key or `AI_PROVIDER="mock"`.
5. Import the repo into Vercel, add the environment variables, and deploy.
6. Run `DATABASE_URL=... npm run db:migrate` once.
7. Verify `/api/health`, sign-up, chat, uploads, the timer, export, and deletion.

> Vercel cannot reach `127.0.0.1:11434`. The local model is for local development;
> hosted deployments need a cloud provider or demo mode. Nemotron via OpenRouter works
> on Vercel because it is a cloud API.

---

## Project structure

```text
src/
  app/                 Pages, legal pages, API routes, health probe
  components/          Chat, sidebar, settings, guided routine player
  lib/
    ai/                Providers, prompts, routing, safety, SSE
    auth/              Clerk-backed user + profile resolution
    db/                Drizzle schema and PGlite/Neon adapter
    services/          Conversations, attachments, usage, rate limits
    routines.ts        Guided movement/relaxation library
  instrumentation.ts   Production error logging
  proxy.ts             Clerk route protection
drizzle/               SQL migrations
e2e/                   Playwright specs + auth setup
tests/                 Vitest unit/integration tests
scripts/eval.ts        120-question evaluation suite
scripts/setup-local-ai.ps1  Ollama install + local model setup (no API key)
```

---

## Safety and privacy

LifePilot provides general information, not medical, mental-health, financial, or legal
advice. Movement routines include stop-if-pain guidance. Crisis-related messages are
answered with support resources instead of ordinary coaching. Chat input is screened for
prompt-injection attempts, and generated code is labeled for review before production
use.

The privacy policy and terms in `src/app/privacy` and `src/app/terms` are **starting
templates**, not legal advice. Have them reviewed before a public commercial launch.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `PGlite failed to initialize` | Stop other dev servers using the same data folder. If none are running, delete `%LOCALAPPDATA%\lifepilot\pglite` (or your `PGLITE_DATA_DIR`) and restart. |
| Local DB broke after moving the project | Keep the project out of OneDrive/iCloud-synced folders; the default DB path already avoids them. |
| `npm.ps1 cannot be loaded` on Windows | Use `npm.cmd run <script>`. |
| Clerk keeps asking for a verification code in e2e | Development instances only accept test emails with `+clerk_test`; the suite handles the resend flow automatically. |
| “Clerk has been loaded with development keys” | Expected locally. Create a production instance before deploying. |
| `Could not reach your local model` | Run `npm run local:ai`. Confirm `http://127.0.0.1:11434/api/tags` responds. |
| `The local model "qwen2.5-coder:7b" is not installed` | Run `npm run local:ai` or `ollama pull qwen2.5-coder:7b`. |
| `input rejected by content safety screening` | The free cloud model's moderation filter rejected the prompt. LifePilot answers with the local model automatically; you can also rephrase the message. |
| The first local answer takes a long time | The model is loading on CPU. Wait for the first token; use `qwen2.5:3b` for faster replies. |
| Ollama models fill the C: drive | The setup script stores models in `D:\ollama-models` through `OLLAMA_MODELS`. Set it before starting Ollama. |
| Build fails while the dev server is running | Stop the dev server, then run `npm run build`. |
| Pages reload nonstop in development | Usually a corrupted Turbopack cache or a full disk. Stop `next dev`, delete `.next`, free space on the drive, and restart. |

---

## License

Private project. Add a license before distributing.
