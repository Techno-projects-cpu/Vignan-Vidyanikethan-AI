# Deploy Vignan Vidyanikethan AI for $0

This repository is now a clean, root-level Vignan Vidyanikethan AI app. The old school-website files were removed. It can be deployed to Render's free web service and backed by Supabase's free tier.

## What is already done

- All files except `.git` were cleared and rewritten with the Vignan Vidyanikethan AI code.
- The PWA is served from the site root (`/`), not `/study-ai/`.
- A free AI router is built into `serve.mjs` / `server/free-router.mjs`.
- Supabase project created: **Vignan-Vidyanikethan-AI**, ref `dwmzbrrnqxzdoxrxbrna`, region `ap-south-1`.
- Migration `20261027150656_create_vignan_ai_schema` applied: profiles, sessions, RLS, triggers, progress and leaderboard helpers.
- Supabase Auth email signup is enabled and `mailer_autoconfirm` is on, so synthetic student emails do not need real delivery.
- `render.yaml`, `.env.example`, `supabase/migrations/`, and an optional `supabase/functions/vignan-ai/` Edge Function are included.
- The premium monochrome shell includes the command menu (`Ctrl/⌘ + K`), an Ask composer, PDF/text upload, public-link import, and built-in **Bolt** cited-excerpt lookup. Model routing is tucked away in advanced Settings.
- Advanced model, key, web, privacy and appearance controls are hidden behind the command menu and **Settings → Advanced settings**.

## 1. Confirm the GitHub repo

The repository is now **Techno-projects-cpu/Vignan-Vidyanikethan-AI**. The old `Vignan-Vidyanikethan-E.M.-School` URL redirects here, so Render's existing deploy hook keeps working.

If a local checkout still points at the old URL, run:

```bash
git remote set-url origin https://github.com/Techno-projects-cpu/Vignan-Vidyanikethan-AI.git
```

## 2a. The branch Render builds must be `main`

A web service is wired to **one branch**, and it is easy to point it at the
branch a pull request was opened from. Do not. That branch stops moving the
moment the pull request is merged, and the service then keeps deploying the same
old commit forever, with every sign of success.

This has already happened here once. Render was pointed at
`arena/f2a1402d-…`, which ended at 2.25.1; three later releases were merged to
`main` and never reached the live site, while GitHub Pages and Vercel — both
wired to `main` — updated within a minute. The symptom is a site that reports a
version older than `main`'s `package.json` while its build log looks perfectly
healthy.

**The fix, in Render:** *Service → Settings → Build & Deploy → Branch* → `main`,
then *Manual Deploy → Deploy latest commit*. `render.yaml` now pins
`branch: main` so a blueprint-driven service cannot drift again.

**Checking it in one command, without the dashboard:**

```sh
npm run deployed                       # checks the live Render host
npm run deployed -- https://other.example
```

It reads the version this checkout would deploy, asks the host what it is
running, and prints both. On a mismatch it says how far behind the host is and
which dropdown to change. Exit code 0 means they agree, 1 means they do not, 2
means the host could not be reached.

The same answer by hand — `/api/health` now reports the commit and branch the
host actually built, which is the fact that makes a wrong-branch deploy visible:

```sh
curl -s https://<your-service>.onrender.com/api/health \
  | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['version'], d['build'])"

# {'commit': 'fe4aed6…', 'branch': 'arena/f2a1402d-…', 'service': '…', 'hosted': True}
#   the code is fine; that branch is simply not main.
```

If the branch named there is not `main`, the service is building something other
than the repository's default branch, and nothing about the code is wrong.

**Delete a stale branch once its pull request is merged.** A merged `arena/…`
branch left on the remote is a future deployment pointed at a dead end. (This
session cannot delete them; the repository owner can, from the branches page.)

## 2b. Moving the public address

Render gives a new service a new hostname, and the repository has to follow it in one place or 26. Every absolute URL — canonical links, `og:url`, preview images, `sitemap.xml`, `blog/feed.xml`, `robots.txt`, `.well-known/security.txt`, the JSON-LD blocks, the README and `tools/check-deployed.mjs` — is rewritten by one command:

```bash
npm run set-origin -- https://your-service.onrender.com   # rewrite
npm run set-origin -- https://your-service.onrender.com --dry-run   # look first
npm run check                                              # prove it
```

The address itself lives in the canonical link in `index.html`, and `tests/origin.test.mjs` reads it from there rather than restating it. That test fails if any page, sitemap entry, feed item, structured-data block or documentation file names a different host for this project — so a half-finished move cannot be merged. Older hostnames such as `vignanvidyanikethanai.onrender.com` are rewritten; placeholders like `<your-service>.onrender.com` are not, because they are instructions, not addresses.

After moving, re-verify the Google Search Console property against the new address (see the README) — a verification token is tied to the host it was issued for.

## 2. Create the Render web service

1. Push this branch to GitHub.
2. In Render, choose **New → Web Service**, connect the repo, and let it use `render.yaml`.
3. Render will run `npm run precache` then `npm start`.
4. Health check path is `/api/health`.

Render free web services sleep after inactivity and have limited instance hours; its free Postgres also expires after 30 days. That is why Supabase holds accounts ([Render free-tier notes](https://render.com/articles/platforms-with-a-real-free-tier-for-developers-in-2026)). Supabase's free tier includes 50,000 MAUs, a 500 MB database and 500,000 Edge Function invocations, but pauses after a week of database inactivity ([Supabase billing docs](https://supabase.com/docs/guides/platform/billing-on-supabase)).

## Check it: /setup

Open **`https://<your-service>.onrender.com/setup`**. It is a plain page for a human: every Supabase variable, whether it is set, and — without ever printing a key — whether each value has the *shape* it should (a publishable key starts `sb_publishable_`, a secret key starts `sb_secret_`, legacy `eyJ…` keys are flagged as legacy).

It catches the two mistakes that account for nearly every broken deployment:

- a **publishable** key pasted into `SUPABASE_SERVICE_ROLE_KEY`, or the reverse;
- a variable left empty after a rename, which the page names explicitly.

The page refreshes every 15 seconds while something is wrong, links straight to the Supabase project's **Settings → API Keys** page and the Render environment, and shows the release, accounts backend, social backend, offline readiness, web fallback and how many server AI keys are loaded. It is marked `noindex`, sends `Cache-Control: no-store` and reveals no secret, so a screenshot is safe to share. `/api/health` remains the machine-readable equivalent.

## Operator console at /admin (off by default)

The school has to be able to answer "what do you hold about my child?" and to take a backup. `/admin` does exactly that, and refuses to do more.

**Turn it on**

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output into **Render → Environment** as `STUDY_AI_ADMIN_TOKEN`, save, wait for the redeploy, then open `/admin` and paste the same value once. The console stays off — for everyone, including you — until that variable holds at least 24 characters. Rotating the variable signs every console session out, which is how you revoke access if a laptop is lost.

**What it shows:** username, age band, gender choice, signup date, quizzes, average, XP, streak and referrals. Search by username, page through 100 at a time, and download a backup as JSON or CSV.

**What it cannot do, by design:**

- no passwords or hashes — those live in Supabase Auth and are never read by this project;
- no impersonation: there is no endpoint that issues a session for another person, and a test fails if one appears;
- no reading of books, chats, study sheets, decks or answers — they are in each student's browser and never uploaded, so there is nothing on the server to read;
- no editing of marks or progress.

**How it is protected:** constant-time token comparison, a signed HttpOnly `SameSite=Strict` cookie that expires after eight hours, a per-session form token for sign-out, same-origin checks on both POSTs, five attempts per address per ten minutes, `no-store`, `noindex`, and an audit line in the Render log for every sign-in, listing, export and sign-out. The token itself is never logged, and a test asserts that.

**Before term starts:** tell students and parents that this exists — `privacy.html` says so in plain words — and keep the token to yourself. It is the only key to the console.

## 3. Add Render environment variables

Add these in **Render → Environment**. The blank key values below are placeholders: copy the actual values directly from your Supabase dashboard. Never commit a secret, paste it in chat, or put it in browser code.

```dotenv
STUDY_AI_ACCOUNTS_BACKEND=supabase
STUDY_AI_COOKIE_SECURE=true
SUPABASE_URL=https://dwmzbrrnqxzdoxrxbrna.supabase.co
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STUDY_AI_FREE_ROUTER=true
STUDY_AI_FREE_ROUTER_ORDER=gemini,groq,cloudflare,openrouter,mistral,cohere,bytez,arena,primary
STUDY_AI_KEY_COOLDOWN_MS=60000
STUDY_AI_STUDENT_KEY_FALLBACK=true
```

Get the keys from **Supabase → Settings → API Keys** (there is no separate *Settings → API* page any more, and older tutorials will send you to a page that does not exist). Supabase renamed the pair: the old **anon** key is now the **publishable** key (`sb_publishable_…`) and the old **service_role** key is now the **secret** key (`sb_secret_…`). If your project has not created the new pair yet, the dashboard offers *Create new API keys*; creating them does not break the legacy ones.

Put the **publishable** key in `SUPABASE_ANON_KEY` and the **secret** key in `SUPABASE_SERVICE_ROLE_KEY`. The variable names are historical and stay the same; `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` are accepted as aliases, and legacy anon/service-role JWTs still work. New secret keys can be rotated individually; see [Supabase's migration guide](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys).

If `/api/health` reports `"accounts": "unavailable"`, read `accountsConfig.missing` — it names the variable that is wrong or empty (never the value) — or the Render log, which prints the same list.

Run `npm run secrets` before every push, or `npm run check`, which includes it. The scanner knows the shape of Supabase, Google, OpenAI, GitHub, Slack, Cloudflare and AWS credentials, refuses to print the value it found, and exits non-zero if anything looks live. A key that reaches Git is a key that must be revoked, not deleted: the history keeps it, and this repository is public.

**If a key is ever pasted into a chat, an issue or a screenshot,** treat it as compromised even when nothing was committed. Revoke it in the provider's dashboard, create a replacement, update Render, redeploy, and confirm `/api/health` still reports `"accounts": "supabase"`. Rotating takes about two minutes and costs nothing.

If a legacy service-role key was exposed, move both Render variables to the new keys, redeploy and verify registration, login and `/api/leaderboard`. Then disable legacy API keys in Supabase **only after** checking that no other application still uses them. This is a project-wide change and can interrupt other clients. Never publish either secret.

The app creates student accounts through Supabase's **admin** API. For a dedicated project, consider disabling direct public Supabase signups (while leaving the email provider enabled) so students cannot bypass server-side validation. This setting affects every application using the project. After changing it, verify website registration and login before relying on it. The guardian-permission checkbox is self-attestation, not verified parental consent.

Before inviting students, the operator should review `privacy.html` and `terms.html` with appropriate legal guidance, add a real contact channel, decide server-side retention and deletion procedures, and arrange any required guardian consent. Deleting local data does not delete an account or downloaded files, and there is currently no self-service account deletion.

If Supabase settings are missing or an obvious placeholder was pasted, `/api/health` reports `accountsBackend: "unavailable"`; account requests return 503 instead of silently creating local, ephemeral accounts. Guest study still works. A `"supabase"` health value means the settings look present, not that credentials or connectivity were tested.

### 3d. Run both SQL migrations once (accounts **and** friends)

Supabase needs two migrations. `20261027000000_vignan_ai.sql` creates the account, session, leaderboard and progress tables; `20261028000000_vignan_social.sql` creates the friends, notification, chat and game tables. Both are idempotent — running them twice is harmless.

1. Open <https://supabase.com/dashboard> → your project → **SQL Editor** → **New query**.
2. Paste the contents of `supabase/migrations/20261027000000_vignan_ai.sql`, press **Run**.
3. Paste the contents of `supabase/migrations/20261028000000_vignan_social.sql`, press **Run**. `npm run sql:social` prints this file with the instructions attached.
4. Wait about ten seconds for PostgREST to refresh its schema cache, then reload the site. No redeploy is needed.

Without the second migration, login and the leaderboard work but **Friends, Chat and Play fail**. The app now says so plainly — the server answers 503 with *"Friends, chat and games are not set up on this server yet…"* and logs the exact missing tables at boot. To check the database without opening the app:

```bash
curl -s https://YOUR-SERVICE.onrender.com/api/health?social=1
```

`socialReady: true` means every table answered. When it is `false`, `socialCheck.missing` lists the tables that are still missing and `socialCheck.detail` says why. `npm start` also prints one line at boot — either `Social store: 7 tables` or a warning naming the migration to run.

> The project used by this school (`dwmzbrrnqxzdoxrxbrna`) already has both migrations applied, so Friends, Chat and Play work there today. Run them yourself only on a **new** Supabase project.

## 4. Use a real local AI — or add your own free keys

**No API keys are bundled.** Public, leaked or shared keys are not safe: they can expose private data, exhaust someone else's quota, and create surprise bills. Generate keys from your own provider accounts and paste only the secret value into Render → Environment. The app's **Settings → Advanced settings → Official free-tier API keys** panel links directly to every official key page.

### 4a. Keyless local model (recommended for offline)

The app bundles WebLLM and a Web Worker. In **Settings → Advanced settings → Real local model**, choose Meta Llama 3.2 1B, SmolLM2, or Qwen2.5, then press **Download & enable**. The first download needs internet; after that the model is cached in the browser and answers, quizzes, flashcards, grading and verification run on the device with Vignan's textbook rules. WebGPU is required; Ollama (`ollama pull llama3.2:1b`) and the cited-excerpt engine are the fallbacks. See `LOCAL_AI.md`.

### 4b. Optional server free router with multiple keys

Add one or more of these. **A single env var may contain several keys** — separate them with commas or newlines. Alternatively use the plural alias (`STUDY_AI_GEMINI_KEYS`, `STUDY_AI_GROQ_KEYS`, `STUDY_AI_CLOUDFLARE_TOKENS`, etc.). Vignan deduplicates the values, creates one internal upstream per key, tries them in order, and pauses a quota-limited key for `STUDY_AI_KEY_COOLDOWN_MS` (default 60 s). If all Render keys are exhausted, student keys from Settings are tried next; if those also fail, the offline engine answers.

```dotenv
STUDY_AI_GEMINI_KEY=<key1>,<key2>
STUDY_AI_GEMINI_KEYS=<key3>\n<key4>
STUDY_AI_GROQ_KEY=<Groq keys comma/newline separated>
STUDY_AI_OPENROUTER_KEY=<OpenRouter key>
STUDY_AI_CLOUDFLARE_ACCOUNT_ID=<Cloudflare account id>
STUDY_AI_CLOUDFLARE_TOKEN=<Cloudflare token 1>,<Cloudflare token 2>
STUDY_AI_MISTRAL_KEY=<Mistral free-mode keys>
STUDY_AI_COHERE_KEY=<Cohere trial keys>
# Bytez is metered, not free: it answers only when this key is set, and it sits
# after the free tiers in the order above. See 4d.
STUDY_AI_BYTEZ_KEY=<Bytez key>
STUDY_AI_BYTEZ_MODEL=Qwen/Qwen3-4B
STUDY_AI_ARENA_KEY=<Arena workspace API key, optional>
```

Key values never appear in `/api/health`, logs, errors, exports or the public leaderboard. Health only reports counts such as `keyPool.serverKeys`.

### 4c. Student-owned keys in account settings

When every official Render key is over, students can open **Settings → Advanced settings → Your own API keys** (also reachable from **Progress → My AI keys** or the **Add keys** button on the Ask screen). They choose a provider, optionally adjust its official endpoint/model, and paste one or more keys. The keys are:

- stored only in that browser's local settings, not in Supabase accounts;
- sent per request to this site's own `/api/ai` proxy, never to another origin chosen by arbitrary URL input;
- excluded from JSON exports and the public leaderboard;
- tried only after the Render pool, or during the explicit **Test my keys** button;
- clearable per provider, and removable by **Delete all local data**.

`STUDY_AI_STUDENT_KEY_FALLBACK=false` disables this school-wide. Warn students not to add keys on shared computers. Direct browser provider keys also rotate, but the server proxy remains the safer production path.

### 4d. Metered providers: Bytez

**Bytez is not a free tier.** It is one OpenAI-compatible door onto a catalogue of open-weight models (Qwen, Llama, Mistral, Gemma …) and it bills per call in credits. Because the whole point of this project is a $0 default, Bytez sits **after** the free providers in `STUDY_AI_FREE_ROUTER_ORDER` and is built only when `STUDY_AI_BYTEZ_KEY` is set — no key, no upstream, no surprise invoice.

Two details that make the difference between working and a 404:

- the chat route is **nested**: `https://api.bytez.com/models/v2/openai/v1/chat/completions`, not `https://api.bytez.com/v1/chat/completions`. Set `STUDY_AI_BYTEZ_ENDPOINT=https://api.bytez.com/models/v2/openai/v1` and leave it alone; the router appends `/chat/completions` itself.
- `STUDY_AI_BYTEZ_MODEL` must be a model id from <https://bytez.com/models>. The default is `Qwen/Qwen3-4B`, the model Bytez documents in its own chat example. A wrong id is a 4xx from Bytez, which the router treats as a failed provider and steps past.

```dotenv
STUDY_AI_BYTEZ_KEY=<your Bytez key>
STUDY_AI_BYTEZ_MODEL=Qwen/Qwen3-4B
STUDY_AI_BYTEZ_ENDPOINT=https://api.bytez.com/models/v2/openai/v1
```

**Pasting a whole environment at once.** Render → Environment accepts **Add from .env**: paste a file of `NAME=value` lines and every variable is created in one go. A filled-in `.env` is exactly that file; `.env` is git-ignored, so it stays on your machine. Do not paste a partial file over a working service without checking that the account variables (`STUDY_AI_ACCOUNTS_BACKEND`, `SUPABASE_*`, `STUDY_AI_ADMIN_TOKEN`) are already present — Render keeps variables you do not mention, but re-typing a value by hand is where they get broken.

Free-tier reality (Oct 2026):

- Gemini has free Flash / Flash-Lite rows, but Google no longer publishes fixed free RPM/RPD; limits are shown per project in AI Studio ([overview](https://www.memetik.ai/guides/gemini-api-free-tier-limits)).
- Groq has a no-card free tier with per-model rate limits, roughly 30 RPM / 1,000 RPD on GPT-OSS models ([2026 review](https://omidsaffari.com/blog/groq-pricing)).
- OpenRouter free models are capped at 20 RPM and 50 requests/day on an unfunded account ([rate limits](https://openrouter.zendesk.com/hc/en-us/articles/39501163636379-OpenRouter-Rate-Limits-What-You-Need-to-Know)).
- Cloudflare Workers AI gives 10,000 free Neurons/day ([official pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)).
- Mistral Free mode and Cohere trial keys have account-specific limits; Cohere trial keys are for evaluation only.
- **Bytez is metered** — credits per call, no free tier, catalogue and pricing at <https://bytez.com>. It is an optional top-up for quiet periods, never the default engine.
- **Arena.ai free-router keys are not for websites.** They are documented for Claude Code / Claude Desktop; other harnesses such as `curl` or a server-side `fetch` get 403 restrictions ([Arena docs](https://platform.arena.ai/docs), [harness note](https://portal.api.preview.arena.ai/docs/windows)). Use only a workspace API key if you add Arena.

There is no legitimate “free unlimited AI API”. The local open-weight model and the cited-excerpt engine are the truly unlimited $0 fallbacks.

### 4d. Wikipedia fallback and public URL reading

The Node server searches the Wikipedia edition for the selected interface language (33 languages, RTL included), plus the DuckDuckGo Instant Answer API and Simple English Wikipedia as a last resort, without a key, when a new student's books have no match. It may read the top two result pages so the answer quotes real passages. The composer switch turns fallback off, and existing saved opt-outs remain off. The query, including a recent topic for follow-ups, is sent to Wikipedia (or a configured provider); public URLs explicitly requested in Ask or Library are fetched by the site server. Warn students not to submit sensitive queries or private links. Wikipedia is not a whole-web search and excerpts can be incomplete or wrong. Operators can set `STUDY_AI_WIKIPEDIA_SEARCH=false` to disable this default, or set `STUDY_AI_SEARCH_URL` to override it with a JSON provider. See the README for privacy, file limits, SSRF controls and unsupported formats.

`/api/fetch` needs the Node server. It blocks private IPs, unusual ports and credential-bearing URLs, pins validated DNS answers, rechecks redirects and limits duration, bytes and concurrency. These are safeguards, not a substitute for malware scanning or abuse monitoring. Rate limits are per instance and reset on restart; consider edge controls if the site receives sustained abuse.

## 5. Verify the deployment

```bash
curl https://<your-render-service>.onrender.com/api/health
# {"ok":true,"brand":"Vignan Vidyanikethan AI","ai":true,
#  "aiProviders":["gemini","groq"],"freeRouter":true,
#  "keyPool":{"serverKeys":4,"coolingKeys":0,"cooldownMs":60000,"studentKeyFallback":true},
#  "accountsBackend":"supabase","offlineReady":true,"localAI":{"bundled":true},...}
```

Open the root URL. Bolt remains the default even when `/api/health` reports `ai:true`. Enable the server router explicitly in **Settings → Advanced settings** if desired, or enable a bundled local model. If every provider is down, Bolt still returns cited excerpts from the library.

## 6. Optional: Supabase Edge Function

`supabase/functions/vignan-ai/` contains a Deno Edge Function that can replace the Render `/api/ai` proxy:

```bash
supabase functions deploy vignan-ai --no-verify-jwt
supabase secrets set STUDY_AI_GEMINI_KEYS='key1,key2' STUDY_AI_GROQ_KEYS='key3,key4'
```

The Edge Function uses the same comma/newline-separated key pools and student BYOK payload as the Render server. Because Edge Functions are stateless, its quota cooldowns are per request rather than in-memory between requests.

Then set the `server` provider endpoint in **Settings → Advanced settings → Provider setup** to:

```
https://dwmzbrrnqxzdoxrxbrna.supabase.co/functions/v1/vignan-ai
```

This can avoid Render cold starts for AI calls, but the Node server is still needed for accounts unless you also move those to Supabase Auth client-side.

## Adding multiple Groq keys (server-only)

In Render → service → Environment, use `STUDY_AI_GROQ_KEYS` with a comma-separated
list of keys, or `STUDY_AI_GROQ_KEY` for a single key. After this release, individual
slots `STUDY_AI_GROQ_KEY_1`, `STUDY_AI_GROQ_KEY_2`, etc. also work. Lists and slots
are combined and deduplicated; numeric slots are read in numeric order. Existing
prefix precedence is retained for each slot. Do not put real values into this
tracked file, browser code, APK or chat. Save the environment and redeploy.

The server rotates official first attempts for normal /api/ai calls and tries
remaining eligible keys/providers on failure, skipping cooled-down keys. It does
not send every question to all keys in parallel. Multiple keys from the same Groq
project/account can share quotas; adding keys does not bypass provider limits.
`STUDY_AI_FREE_ROUTER=false` or a restrictive `STUDY_AI_FREE_ROUTER_ORDER` can
intentionally limit the pool: keep the router enabled and include groq in the order
if you want Groq eligible alongside other configured providers. Model remains
controlled separately by `STUDY_AI_GROQ_MODEL`.

## Groq + OpenRouter provider-fair routing

Normal /api/ai requests now alternate first-choice providers and rotate keys inside
each provider, interleaving alternate providers before trying every key of one provider.
Three Groq keys and one OpenRouter key therefore do not give Groq three times as many
first attempts. Student keys remain appended after the official pool. Existing configured
provider order determines the initial order, not a quality/price ranking.

Set STUDY_AI_OPENROUTER_MODEL=openrouter/free to request OpenRouter's free router;
manual model IDs remain unchanged and may be billable. Groq keeps its configured
STUDY_AI_GROQ_MODEL. This change does not discover Groq models or infer pricing.
Keep STUDY_AI_FREE_ROUTER enabled and both providers included in any custom order.

Each upstream attempt gets up to 10 seconds inside the existing shared 25-second
budget when multiple routes exist; a sole route can use the remaining whole budget.
A slow provider can now fall back rather than consume the entire budget. This trades
long single-attempt reasoning time for interactive resilience. A timeout/5xx route is
briefly cooled down; numeric Retry-After is respected within a five-minute ceiling
for eligible HTTP failures. Existing all-keys-cooling recovery still allows a recovery
probe rather than guaranteeing no calls until reset. Rotation/cooldowns are process-local,
not distributed and not provider quota bypass. Live account quotas still apply.

### API-first chat (2.57.0 / cache 108)

With a successful `/api/health` reporting `ai: true`, hosted keys now replace
saved offline/WebLLM task routes, including old router-dismissed settings.
Explicit Offline mode remains authoritative. Other configured API routes are
preserved. A student submitting a question retries a failed/cold-start boot health
probe before accepting a device-only route. Ordinary chat calls the model before
built-in lessons/casual replies or snippet search; vague help requests ask for
clarification. Grounded textbook matches still supply passages/citations; general
conversation is labelled not source-verified. Explicit app commands, safety replies,
creator attribution, study sheets and guarded public-link flows remain specialised.
On failure, the existing study fallback remains available; configured API fallback
precedes already-loaded WebLLM. WebLLM recovery never forces a model download.

Groq's default is now `openai/gpt-oss-120b` (was 20b). Existing explicit environment
values are deliberately not overwritten: to upgrade an installation pinned to 20b,
set `STUDY_AI_GROQ_MODEL=openai/gpt-oss-120b` in Render. OpenRouter remains
`openrouter/free`; availability/model selection is controlled by OpenRouter, not a
quality guarantee. Key rotation and shared provider deadline are unchanged. A larger
model may have different latency/quotas. No real keys were added or tested here.

### Vercel frontend API bridge (2.57.1 / cache 109)

The verified frontend hostname is `vignanvidyanikethanai.vercel.app`.
`vercel.json` now externally rewrites `/api/:path*` to the existing Render
backend at `https://vignan-vidyanikethan-ai-1.onrender.com/api/:path*`.
This is not a backend migration; keys and persistent storage stay on Render.
The backend explicitly allows that exact frontend Origin, not arbitrary Vercel
previews, forwarded hosts or lookalike domains. Existing auth CSRF checks remain.
Deploy BOTH main on Render and the updated Vercel configuration: an older Render
backend may reject proxied POSTs until it includes the exact-origin allowance.
A Vercel static READY status alone never establishes functioning AI APIs.
Render cold starts and upstream quotas still affect the Vercel frontend.

The school-note matcher no longer treats the single word Vignan as a school
question. When the primary model fails, normal online chat displays an explicit
AI-unavailable response rather than silently using unrelated built-in notes.
Offline mode keeps its deterministic study tools. No /ai route or start-page
split has been implemented as part of this correction.

### Broader search indexes and Android 2.59

The APK uses the same Render backend as the website; provider keys are never
bundled. Wikipedia + DuckDuckGo Instant Answers are a deliberately limited,
keyless fallback, not a full ranked web index. Optional separate search credentials:

- `STUDY_AI_BRAVE_SEARCH_API_KEY`: Brave Web Search (existing adapter).
- `STUDY_AI_TAVILY_API_KEY`: Tavily basic search, raw content/answer disabled.
- `STUDY_AI_SERPER_API_KEY`: Serper's Google-backed organic results API.

Each requires its own provider account and is subject to provider quotas/pricing;
Groq/OpenRouter credentials do not activate them. None are configured by this patch.
Configured indexes run in parallel under the shared search timeout. Successful
results interleave, deduplicate, retain source labels, and survive another provider
failing. Response size guards, fixed HTTPS endpoints, redirect rejection and safe
result URL validation remain. Health lists only configured sources. Disabling the
legacy `STUDY_AI_WIKIPEDIA_SEARCH` flag disables both keyless sources, not separately
configured full-web indexes. A custom SEARCH_URL retains its explicit override.

Ordinary greetings remain API-first with no web request. Explicit “search the web”,
“search online”, “latest”, etc. request available web sources before model synthesis
when web search is enabled. Sources are linked; absent live results are not replaced
with invented fresh evidence. This English request detector isn't full multilingual
intent understanding or proof that an index covers every site.

Install the new preview APK for launcher/header/splash/file-picker changes, AND
redeploy Render from main for search changes. Keep device storage exports before
uninstalling an older preview: CI debug signing keys may differ. Physical device
validation and persistent production signing remain separate release gates.
