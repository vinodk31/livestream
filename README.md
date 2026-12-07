# InstantLive

Go live from the browser, share a link, and viewers watch instantly: no account, no app, no sign-up.

**Status:** Phase 1 complete: authentication, host dashboard, streams (privacy, passcodes, thumbnails, share links, QR codes), live streaming (browser studio, OBS/RTMP, viewer player, chat), recording & replay, admin & reports, invites (guest lists, co-hosts, referrals, scheduling & calendar), security hardening, and the public site (landing, Terms, Privacy, SEO).

## Stack

| Concern | Choice |
|---|---|
| App + API | Next.js 16 (App Router, Server Actions, Route Handlers), TypeScript |
| UI | Tailwind CSS v4, shadcn/ui-style components (`src/components/ui`) |
| Database | PostgreSQL (Neon on Vercel) with Drizzle ORM + SQL migrations in `drizzle/` |
| Auth | Email + password (argon2id), 15-min JWT access token + rotating 30-day refresh token in `__Host-` httpOnly cookies |
| Rate limiting | Upstash Redis (falls back to in-memory locally) |
| File storage | Vercel Blob for thumbnails (saved to `.uploads/` locally) |
| QR codes | `qrcode`, rendered server-side as SVG/PNG |
| Email | Resend (prints to the console locally) |
| Streaming | LiveKit Cloud: WebRTC with simulcast + adaptive quality; RTMP ingress for OBS |
| Tests | Vitest; integration tests run against real Postgres in-process via PGlite |

## Project layout

```
src/
  app/
    (auth)/          login, register, forgot/reset password + server actions
    (app)/           signed-in area (dashboard, streams, settings…)
    verify-email/    email verification link handler
    api/auth/        refresh endpoint for long-lived client tabs
  components/        UI components (ui/ = shadcn-style primitives)
  lib/               shared client/server code (validation, utils)
  server/            server-only code
    auth/            jwt, cookies, password hashing, session DAL, auth service
    db/              Drizzle schema + client
    email/           Resend sender + templates
    audit.ts         audit log writer
    rate-limit.ts    all rate limits in one place
  proxy.ts           session refresh + optimistic route guard (Next 16's "middleware")
drizzle/             generated SQL migrations (committed)
tests/               unit + integration tests
scripts/             migrate + make-admin
```

## Local development

Requirements: Node 22+, and Postgres 16 (Docker is easiest).

```bash
npm install
cp .env.example .env.local      # then set AUTH_SECRET: openssl rand -base64 48
docker compose up -d            # local Postgres on :5432
npm run db:migrate
npm run dev                     # http://localhost:3000
```

Without `RESEND_API_KEY`, emails (verification and password-reset codes) are printed in the terminal running `npm run dev`, so you can copy the 6-digit code.

Make yourself an admin after signing up:

```bash
npm run db:make-admin -- you@example.com
```

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm test` | Unit + integration tests (no external DB needed) |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm run db:generate` | Create a migration after editing `src/server/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |

## Deploying to Vercel

1. **Import** the GitHub repo in Vercel (framework: Next.js, defaults are fine). Vercel runs `vercel-build`, which applies database migrations and then builds.
2. **Storage tab → add:**
   - **Neon Postgres**: sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
   - **Upstash Redis**: sets `KV_REST_API_URL` and `KV_REST_API_TOKEN` (shared rate limits across instances).
   - **Blob**: sets `BLOB_READ_WRITE_TOKEN` (stream thumbnails; without it, uploads are refused in production).
3. **Settings → Environment Variables:**

   | Name | Value |
   |---|---|
   | `AUTH_SECRET` | output of `openssl rand -base64 48` |
   | `APP_URL` | your production URL, e.g. `https://instantlive.vercel.app` |
   | `RESEND_API_KEY` | from resend.com → API Keys |
   | `EMAIL_FROM` | e.g. `InstantLive <no-reply@yourdomain.com>` (domain verified in Resend) |
   | `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | from LiveKit Cloud → Settings → Keys |
   | `RECORDING_S3_*` | recording bucket (see [Recording & replays](#recording--replays)) |
   | `CRON_SECRET` | any long random string (daily cleanup) |
   | `CONTACT_EMAIL` | where users reach you; shown on Terms, Privacy and the footer |
   | `LEGAL_ENTITY_NAME` | the person or company running the service (defaults to "InstantLive") |
   | `LEGAL_JURISDICTION` | governing law for the Terms, e.g. `the State of California, USA` |

4. **Redeploy.** The first deploy fails until Postgres is connected; that's expected.

> Until you verify a sending domain in Resend, Resend only delivers to your own account email.

### Launch checklist

- [ ] Make your account an admin (`npm run db:make-admin -- you@example.com` against the production database).
- [ ] Buy a domain, add it to the Vercel project, set `APP_URL` to it, and verify it in Resend (`EMAIL_FROM` on that domain).
- [ ] Set `CONTACT_EMAIL`, `LEGAL_ENTITY_NAME` and `LEGAL_JURISDICTION`. Until `CONTACT_EMAIL` is set, the legal pages show a highlighted `[contact email]` placeholder.
- [ ] Have a lawyer review `src/app/terms/page.tsx` and `src/app/privacy/page.tsx` (plain-language drafts written for this app) and bump `LEGAL_UPDATED` in `src/lib/site.ts` when the text changes.
- [ ] Connect Vercel Blob (thumbnails), a recording bucket, and `CRON_SECRET`.
- [ ] Remove `TEST_LOGIN_KEY` / `TEST_LOGIN_EMAIL` from production.
- [ ] Do a real end-to-end stream on a phone and a laptop, with a recording.

## Live streaming

- **Host:** Stream details → **Go live** opens `/studio/[id]`: camera/mic preview, device pickers, mute, camera on/off, flip (phones), screen share (desktop), live timer and viewer count, chat. Or choose **OBS / encoder** to get an RTMP server URL and stream key.
- **Viewers:** `/watch/[slug]` waits until the host is live, then plays automatically (muted, with "Tap for sound"), adapts quality to the connection, and shows chat. Private streams ask for the passcode first; a correct passcode is remembered in an httpOnly cookie that stops working if the host changes the passcode.
- **Reliability:** the studio sends a heartbeat every 15s. If it stops for 60s (tab closed, laptop asleep) the broadcast is ended automatically, so nothing is stuck "live". Reloading the studio while live resumes the same broadcast.
- **Plan limits:** going live checks the month's streaming hours (and ends the broadcast if they run out mid-stream); viewers beyond the plan's limit see "This stream is full" (also enforced by LiveKit's room size).
- **No LiveKit webhooks needed.** Viewer counts come from LiveKit's API on each heartbeat; watch time comes from viewer pings every 30s.
- Requires `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. OBS needs RTMP ingress enabled on the LiveKit project.

## Recording & replays

Every broadcast of a stream with **Record the stream** on is recorded by LiveKit Egress straight to your own S3-compatible bucket. After the broadcast ends, the viewer link shows the latest replay, and the host can watch, download or delete recordings on the stream page. Recordings are deleted after the plan's retention (7 days on Free) by a daily cron job.

**Set up Cloudflare R2 (recommended: no charge for people watching replays):**
1. Cloudflare dashboard → **R2** → **Create bucket** (e.g. `instantlive-recordings`). Keep it private.
2. R2 → **Manage API tokens** → **Create API token** with *Object Read & Write* on that bucket. Copy the Access Key ID and Secret.
3. In Vercel → Environment Variables:

   | Name | Value |
   |---|---|
   | `RECORDING_S3_BUCKET` | `instantlive-recordings` |
   | `RECORDING_S3_ACCESS_KEY_ID` | from step 2 |
   | `RECORDING_S3_SECRET_ACCESS_KEY` | from step 2 |
   | `RECORDING_S3_ENDPOINT` | `https://<account-id>.r2.cloudflarestorage.com` |
   | `RECORDING_S3_REGION` | `auto` |
   | `CRON_SECRET` | any long random string (enables the daily cleanup) |

4. Optional, for instant "replay ready": LiveKit → Settings → **Webhooks** → add `https://<your-site>/api/livekit/webhook`. Without it, the app checks the recording status whenever the stream page or viewer link is opened.

AWS S3 works too: leave `RECORDING_S3_ENDPOINT` empty and set `RECORDING_S3_REGION` (e.g. `us-east-1`).

## Invites & scheduling

- **Guest list** (stream page → Guests): paste names and/or emails, one per line. Each guest gets a personal link `/i/<token>` that opens the stream in one tap (no passcode). Emailed invites include an `.ics` calendar file when the stream is scheduled. The list shows emailed / opened / watched, and you can copy, resend, revoke, restore or remove each link. Guests with an email get a "🔴 Live now" email when a broadcast starts (at most once an hour).
- **Invite only** privacy: the public link shows a locked page; only personal invite links work. Private (passcode) streams also accept invite links.
- **Co-hosts** (stream page → Co-hosts, owner only): invite by email; they accept at `/join/cohost/<token>` with an account using that address. Co-hosts can open the studio, go live/end, use OBS, manage guests and watch/download recordings. They can't edit, delete, or manage co-hosts. Limits and streaming hours come from the owner's plan.
- **Invite friends** (Settings): a personal sign-up link `/register?ref=<code>` and email invitations; sign-ups are credited to the inviter. Set `SIGNUP_INVITE_ONLY=true` to allow sign-up only via a referral link or an invited email address (private beta).
- **Scheduling**: set a start time and length on a stream. Viewers see a countdown in their own time zone with Add to Google Calendar / `.ics`.

Free plan: 100 guests and 2 co-hosts per stream. Until a sending domain is verified in Resend, invite emails only reach your own address. The guest list flags failed emails so you can copy the link instead.

## Admin

`/admin` (admins only; others get a 404): platform overview, users (search, mark verified, disable/enable, delete), streams (search, live/reported/disabled filters, disable/enable), the report queue (viewers use **Report this stream** on the watch page), and the audit log.

Make someone an admin in the Neon SQL editor:

```sql
UPDATE users SET role = 'admin' WHERE lower(email) = 'you@example.com';
```

Disabling a user signs them out everywhere and ends their live broadcasts; disabling a stream ends its broadcast and makes the viewer link show "not found" (the host sees the reason).

## Security notes

- Passwords: argon2id (OWASP parameters); unknown emails take the same time as wrong passwords.
- Sessions: short-lived JWT + opaque refresh tokens stored only as SHA-256 hashes; rotation on every use, with reuse detection that revokes the whole login. Password reset/change signs out other sessions.
- Email verification and password reset use 6-digit codes: single-use, valid 15 minutes, burned after 5 wrong guesses, stored only as an HMAC keyed with `AUTH_SECRET` and bound to the user and purpose; requesting a new code invalidates the old one.
- No account enumeration on forgot-password; login errors are generic.
- Rate limits on login (per IP and per account), sign-up, reset, resend and refresh.
- Audit log of auth, stream, invite and admin events (`audit_logs`), open-redirect protection, CSRF covered by SameSite cookies + Server Action origin checks + Origin checks on public POST routes.
- **Content Security Policy** with a fresh nonce per request (`src/server/csp.ts`, applied in `src/proxy.ts`): scripts only from our origin with the nonce (`'strict-dynamic'`), no plugins, no framing (`frame-ancestors 'none'`), forms only to our origin, and network/media access limited to our origin, LiveKit and the recording bucket. Because Next.js stamps the nonce while rendering, every page renders per request (the root layout awaits `connection()`).
- Other headers: HSTS (preload), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, and a `Permissions-Policy` that only allows camera/mic/screen capture on our own origin.
- Rate limits on every sign-in, email-sending, upload, broadcast and public viewer endpoint; the full list is `RATE_LIMITS` in `src/server/rate-limit.ts`.
- Data minimisation: the daily cron deletes expired sign-in sessions and email codes and strips IP addresses from audit entries after 90 days (`src/server/maintenance.ts`); chat is never stored; report IPs are stored only as an HMAC.
- Dependencies: `npm audit --omit=dev` is clean. `zod` is pinned for `@vercel/blob`'s CLI-config dependency via `overrides`. The remaining advisories are in `drizzle-kit`'s dev-only tooling (esbuild dev server), which is never deployed.
