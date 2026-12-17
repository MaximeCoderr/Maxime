# Deploying LifePilot AI

This guide takes the app from a local checkout to a production deployment on
**Vercel + Neon Postgres + Clerk**, with optional Upstash rate limiting and AI
provider keys.

The application is already production-shaped: authentication is enforced in both the
proxy and every API route, database access is server-only, uploads are private, and a
health endpoint is available for uptime checks.

---

## 1. Prerequisites

Create accounts for:

- [Vercel](https://vercel.com) — hosting
- [Neon](https://neon.tech) — hosted Postgres
- [Clerk](https://clerk.com) — authentication
- [Upstash](https://upstash.com) — Redis rate limiting (recommended)
- An AI provider (Google AI Studio, OpenAI, Anthropic, or OpenRouter) — optional;
  the app runs in labeled demo mode without one

You also need the project in a Git repository (GitHub/GitLab/Bitbucket). If the app
lives in a subfolder, note that path for Vercel’s **Root Directory** setting.

---

## 2. Create the Neon database

1. Create a Neon project in the region closest to your Vercel region.
2. Copy the **pooled** connection string from **Connect**. It looks like:
   ```text
   postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/lifepilot?sslmode=require
   ```
3. Keep the **direct (unpooled)** string handy for migrations.

Runtime uses Neon’s HTTP driver when the URL contains `neon.tech`. Migrations can use
the direct string with `drizzle-kit`.

### Apply migrations

Run once before the first production request, from your machine:

**PowerShell**

```powershell
$env:DATABASE_URL="postgresql://...direct.../lifepilot?sslmode=require"
npm.cmd run db:migrate
Remove-Item Env:DATABASE_URL
```

**macOS/Linux**

```bash
DATABASE_URL="postgresql://...direct.../lifepilot?sslmode=require" npm run db:migrate
```

Alternatively set `DB_AUTO_MIGRATE="true"` in Vercel. The app then applies pending
migrations on first database access. This is convenient for a solo project but makes
migration failures appear during requests; a release step is safer for teams.

> Use a separate Neon branch or database for Vercel **Preview** deployments so test
> data never touches production.

---

## 3. Set up Clerk for production

1. Claim the development application created by `npx clerk@latest init` (the claim URL
   is printed during init and stored under `.clerk/`). Or create a new application.
2. In the Clerk dashboard, create/activate a **Production** instance.
3. Add your production domain and the DNS records Clerk provides (usually CNAMEs).
   Production keys require a real domain; `*.vercel.app` preview URLs should keep using
   a development instance.
4. Enable the sign-in methods you want (email/password and/or Google).
5. Copy the production keys into Vercel:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...`
   - `CLERK_SECRET_KEY=sk_live_...`
6. Keep the redirect settings from `.env.example`:
   ```dotenv
   NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
   NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
   NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/chat
   NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/chat
   ```

For a staging/preview environment, create a second Clerk application (or use the
development instance) and give it its own keys. Never mix development and production
keys in the same deployment.

---

## 4. Create Upstash Redis (recommended)

1. Create a Redis database in Upstash, in a nearby region.
2. Copy the **REST URL** and **REST token**.
3. Set:
   ```dotenv
   UPSTASH_REDIS_REST_URL="https://..."
   UPSTASH_REDIS_REST_TOKEN="..."
   RATE_LIMIT_PER_MINUTE="8"
   RATE_LIMIT_PER_DAY="100"
   ```

Without Upstash, rate limiting falls back to a Postgres table. That works, but Redis is
faster and avoids extra database writes under load.

---

## 5. Choose an AI provider

The local model is the default for local development (`AI_PROVIDER="ollama"`, no API
key). It runs on your PC at `127.0.0.1:11434`, so **Vercel cannot use it**. For a hosted
deployment, set exactly one cloud provider or keep `mock` for demo mode:

> If you deploy with `AI_PROVIDER="ollama"`, chat will fail and `/api/health` will return
> `503` because the local server is unreachable from Vercel.

```dotenv
# Nemotron 3.5 Lightning (free) through OpenRouter — needs a free key
AI_PROVIDER="nemotron"
OPENROUTER_API_KEY="..."

# Google Gemini
AI_PROVIDER="gemini"
GEMINI_API_KEY="..."

# OpenAI
AI_PROVIDER="openai"
OPENAI_API_KEY="..."

# Anthropic
AI_PROVIDER="anthropic"
ANTHROPIC_API_KEY="..."

# Any other OpenRouter model
AI_PROVIDER="openrouter"
AI_MODEL="openai/gpt-4.1-mini"
OPENROUTER_API_KEY="..."
```

Free OpenRouter models run provider-side moderation. A rejected prompt returns a message
such as `input rejected by content safety screening`; locally LifePilot then falls back to
your installed Ollama model. On Vercel there is no local model, so the app shows a clear
"rephrase or switch providers" message instead.

Optional: `AI_MODEL`, `AI_DEEP_MODEL`, `AI_MAX_OUTPUT_TOKENS`,
`AI_DEEP_MAX_OUTPUT_TOKENS`, `MAX_CONTEXT_CHARS`, `MAX_LOCAL_CONTEXT_CHARS`,
`LOCAL_FALLBACK_MODEL`. Set spending limits in the provider dashboard — the app’s
rate limits reduce abuse but cannot cap provider billing by themselves.

For a public demo with no key, keep `AI_PROVIDER="mock"`. The UI clearly labels demo
answers.

---

## 6. Deploy to Vercel

1. Push the project to Git.
2. In Vercel: **Add New → Project**, import the repository.
3. Framework preset: **Next.js**. Build command: `npm run build`. Install command:
   `npm install`. Node.js: **22.x** (the project requires `>=22.12.0`).
4. If the app is not at the repository root, set **Root Directory** to `ai-assistant`.
5. Add environment variables for **Production** (and Preview):

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_live_...` |
   | `CLERK_SECRET_KEY` | `sk_live_...` |
   | `DATABASE_URL` | Neon pooled URL |
   | `NEXT_PUBLIC_APP_URL` | `https://your-domain.com` |
   | `UPSTASH_REDIS_REST_URL` | Upstash REST URL |
   | `UPSTASH_REDIS_REST_TOKEN` | Upstash token |
   | `AI_PROVIDER` + cloud key | a cloud provider; not `ollama` |
   | `RATE_LIMIT_PER_MINUTE` / `RATE_LIMIT_PER_DAY` | `8` / `100` |
   | `MONITORING_WEBHOOK_URL` | optional alert endpoint |

   Do **not** set `PGLITE_DATA_DIR` or leave `DATABASE_URL` empty in production — the app
   throws a clear error instead of trying to write an embedded database to a read-only
   filesystem.

6. Deploy. `NEXT_PUBLIC_*` values are baked in at build time; change them and redeploy
   if needed.
7. Add your custom domain in Vercel and point DNS as instructed.

### Vercel limits to know

- Request body limit: **4.5 MB**. The default upload limit is 3 MB, which fits.
- Function duration: chat streaming sets `maxDuration = 60`; confirm your plan allows it.
- Database and image routes use the Node.js runtime.

---

## 7. Post-deploy verification

Run through this checklist on the production URL:

- [ ] `GET /api/health` returns `200` with `"database":"ok"`.
- [ ] Landing, privacy, and terms pages load; the theme toggle persists.
- [ ] Sign-up and sign-in work with the production Clerk instance.
- [ ] Sending a message streams an answer; the demo badge appears if no AI key is set.
- [ ] A coding answer renders a code block and the copy button works.
- [ ] Conversation search, rename, and delete work.
- [ ] Settings save and persist after a reload.
- [ ] Move & Relax timer starts, pauses, and advances steps.
- [ ] Image upload works and the image stays private in a second account.
- [ ] Export downloads JSON; account deletion removes data.
- [ ] Exceeding the per-minute limit returns `429` with a retry message.
- [ ] Security headers are present:
  ```bash
  curl -I https://your-domain.com
  ```
  Expect `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and
  `Referrer-Policy: strict-origin-when-cross-origin`.

---

## 8. Monitoring, backups, and rollback

### Monitoring

- Point an uptime monitor (Better Stack, UptimeRobot, Vercel checks) at
  `https://your-domain.com/api/health` every 1–5 minutes; alert on non-200.
- Server errors are logged as single-line JSON by `src/instrumentation.ts` and appear in
  Vercel logs.
- Set `MONITORING_WEBHOOK_URL` to any endpoint that accepts JSON (Zapier, Make, a custom
  collector) to receive error events. The app never blocks a response on this webhook.
- Add Sentry/OpenTelemetry later by extending `instrumentation.ts`; no application code
  needs to change.

### Backups

- Enable Neon backups / point-in-time recovery appropriate to your plan.
- Test a restore into a Neon branch before you need it.
- Migrations are additive; avoid dropping columns or tables without a backup and a
  two-step deploy.

### Rollback

- **Application:** Vercel → Deployments → previous deployment → **Promote**.
- **Database:** restore a Neon branch/backup. If a migration is not backward compatible,
  roll back the app first, then the schema.

---

## 9. Security checklist before launch

- [ ] Replace all development Clerk keys with production keys; confirm the development
      warning no longer appears.
- [ ] Confirm `CLERK_SECRET_KEY`, `DATABASE_URL`, and provider keys are **not** prefixed
      with `NEXT_PUBLIC_`.
- [ ] Rotate any key that was ever shared in chat, screenshots, or commits.
- [ ] Have the privacy policy and terms reviewed by a qualified professional. They are
      templates, not legal advice.
- [ ] Configure Clerk bot protection and allowed origins.
- [ ] Set provider spending limits and alert thresholds.
- [ ] Verify a second user cannot open another user’s conversation or image URL.
- [ ] Delete test users from the development Clerk instance; they are not in production.
- [ ] Decide whether to keep the demo provider on a public deployment.
- [ ] Add a `robots.txt` / sitemap if the site should be indexed.

---

## 10. Local production smoke test

Before deploying, you can run the exact production build locally:

```bash
npm run build
npm start
```

With `DATABASE_URL` empty, `npm start` uses the local PGlite database. With a hosted
URL, it uses Neon. Stop `npm run dev` first so the two servers do not compete for the
same local database.

---

## 11. Troubleshooting production

| Symptom | Likely cause / fix |
| --- | --- |
| `DATABASE_URL is required in production` | Add `DATABASE_URL` to the Vercel environment and redeploy. |
| Health check returns `503` | Wrong/expired Neon URL, IP restriction, or database suspended. Test the URL with `psql`. |
| Clerk redirect loop or 401s | Domain not allowed in Clerk, keys from the wrong instance, or missing fallback URLs. |
| Every request is rate-limited | Limits set too low, or multiple instances share one Upstash key as expected. Check `RATE_LIMIT_*`. |
| Image upload returns 413 | File exceeds `MAX_UPLOAD_BYTES` or Vercel’s 4.5 MB body limit. |
| Streaming stops at 60 seconds | Provider latency or Vercel duration limit; lower `AI_DEEP_MAX_OUTPUT_TOKENS` or upgrade the plan. |
| Build fails on `better-sqlite3`/native modules | Not used by this app; ensure the install used the committed lockfile and Node 22. |
| Migrations missing tables | Run `npm run db:migrate` against the production database, or set `DB_AUTO_MIGRATE="true"` temporarily. |

---

## 12. Cost expectations

- **Vercel:** Hobby is enough for a demo; Pro adds team features and longer limits.
- **Neon:** free tier covers early usage; scale the compute size as traffic grows.
- **Clerk:** free tier includes a generous monthly active user allowance.
- **Upstash:** free tier is sufficient for early rate-limit volumes.
- **AI provider:** usage-based and the main variable cost. Start with a small model,
  keep daily limits low, and review the usage dashboard after launch.
