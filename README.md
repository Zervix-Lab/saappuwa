# Saappuwa (saappuwa.com)

A free online stall for Sri Lankan small businesses: a shareable link like
`saappuwa.com/kamala-cakes`, with buyers ordering over WhatsApp. A product by Zervix Lab.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · MongoDB Atlas + Mongoose 8 ·
Auth.js v5 (Google, MongoDB adapter, database sessions) · Zod · Cloudinary (signed direct uploads, no SDK) · Vercel.

> Status: **all 6 phases built**: DB/auth/roles · seller onboarding, settings, items, uploads
> (dashboard in English + Sinhala) · public shop & item pages, WhatsApp ordering, click
> tracking, share images · plans, bank-transfer payments, billing, click stats · admin
> dashboard, payments queue, moderation, super-admin tools, audit log · explore, daily expiry
> job, Telegram alerts, QR share kit, sitemap. See **Go-live checklist** at the end.

## Quick start

```bash
npm install
cp .env.example .env.local      # then fill in MONGODB_URI, AUTH_SECRET, AUTH_GOOGLE_*
npm run db:indexes              # create indexes (safe to re-run)
npm run seed:plans              # Starter 2,000 · Standard 3,000 · Pro 5,000 (monthly; won't overwrite edited prices; add -- --update-prices to reset them)
npm run seed:bank               # bank account sellers pay into (BANK_* in .env.local)
npm run dev                     # http://localhost:3000
```

Then sign in at `/login` with Google, and promote yourself:

```bash
# .env.local: SUPER_ADMIN_EMAIL=you@gmail.com   ADMIN_EMAILS=partner@gmail.com
npm run seed:admins
```

Refresh: `/admin` now opens (it is a 404 for everyone else).

## Roles & permissions

| Role | Who | Can |
|---|---|---|
| `seller` | every new user (default) | own stall + items, upload payment slips, own stats |
| `admin` | partner | review payments, suspend/unsuspend stalls, view all stalls/users/payments |
| `admin` + `isSuperAdmin` | owner | everything + plans/prices, bank details, manage admins, hard delete |

- Buyers never sign in; public pages are fully public.
- All checks live in [`lib/permissions.ts`](lib/permissions.ts) (`can.*`, `owns`) and are enforced
  server-side via [`lib/auth-guards.ts`](lib/auth-guards.ts):
  - pages: `requireUser()`, `requireAdmin()` / `requireSuperAdmin()` (→ **404** for others)
  - server actions / route handlers: `authorize("reviewPayment")`, `authorizeUser()` (throw `AuthzError`)
- There is no UI to create admins: only `npm run seed:admins` (writes to the audit log).
  `npm run seed:admins -- --demote-others` turns unlisted admins back into sellers.
- Sessions are stored in MongoDB, so role changes apply on the next request.

## Accounts: email + password (Google is on hold)

> **Google sign-in is on hold.** The buttons are hidden and the provider is off. To bring it back set
> `NEXT_PUBLIC_GOOGLE_AUTH=true` plus `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` and rebuild (it is read at build time).
> Everything below that mentions Google describes how it works once switched on. Existing Google accounts keep their data.

- Sign-up is **4 steps**: (1) `/register`: name, email, mobile, password, or "Sign up with Google"
  (+ the email code page); (2) `/dashboard/onboarding`: shop name, link, WhatsApp (pre-filled from the
  mobile number), category/city, **logo and cover photo**; (3) `/dashboard/go-live`: choose a **monthly
  package** (Starter Rs 2,000 · Standard Rs 3,000 · Pro Rs 5,000), see the bank account and the exact
  amount, upload the slip + the payer's name; (4) the same page then shows "Waiting for approval" until
  an admin (or the super admin) approves it, within 24 hours. A seller can skip step 3 ("I'll do this
  later") and come back from the dashboard's "Go live" button; Billing is still used for renewals.
  The landing page's package buttons link to `/register?pkg=<price>`, which only preselects that package
  in step 3. The landing page's prices come from `DEFAULT_PLANS` in `lib/constants.ts`: keep it in sync
  with `/admin/plans`.
- `/login`: Google, or email + password. Same generic error for unknown email and wrong password;
  10 attempts per email and 30 per network per 15 minutes.
- Passwords: Node's built-in **scrypt** (`lib/password.ts`), never stored or logged in plain text.
- Sessions: email/password logins get the **same database session** as Google
  (`auth.ts` → `jwt.encode` creates a `sessions` row), so role changes and sign-out-everywhere
  still apply on the next request.
- A Google login is **not** auto-linked to an existing email/password account with the same email
  (password sign-ups aren't email-verified yet); the login page explains what to do.
- Packages: `npm run seed:plans` adds the three; `-- --deactivate-others` switches off old plans.
  Edit prices/items in `/admin/plans`.
- **Email delivery** (`lib/email.ts`): pick ONE provider with env vars:
  - **SMTP** (built-in zero-dependency client, `lib/smtp.ts`): `SMTP_HOST`, `SMTP_PORT` (587 STARTTLS / 465 with `SMTP_SECURE=true`), `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`.
    Gmail works with an **app password** (host `smtp.gmail.com`, port 587).
  - **Resend**: `RESEND_API_KEY`, `EMAIL_FROM` (plain fetch, no SDK).
  - Check it for real: `npm run test:email -- you@gmail.com`.
  - Payment and expiry emails are bilingual (EN + SI in one message; the code emails follow the page language) and sent after the response, so a provider outage never breaks sign-up or approval; if the code email fails the verify page says so and "Send a new code" works at once.
  - Other emails: slip received, shop live, payment rejected (with reason), renewal reminder (3 days before expiry), shop closed (within 24 h of expiry). Expiry runs daily 00:00 Sri Lanka time (`vercel.json`); the shop closes but the account and items stay. Sign-ups never confirmed and with no shop are deleted after 7 days.
- **Email codes (OTP)** use that email delivery:
  - **Confirm email**: after an email/password sign-up the seller gets a 6-digit code and lands on
    `/verify`. Until confirmed, every dashboard page redirects there and every seller action /
    upload is refused (Google accounts count as confirmed).
  - **Forgot password**: `/forgot` (linked from login) → code by email → new password → signed in.
    The reset signs out every other session and lifts a login lockout. The page gives the same
    answer whether or not the email has an account; Google-only accounts get no email.
  - Codes: 6 digits, stored hashed, 10 minutes, 5 wrong tries, single use, 60 s between sends,
    one live code per email + purpose (`emailotps` collection, TTL index).
  - In development with no email provider, codes are printed in the server console **and** saved in plain text in the `devCode` field of the `emailotps` document (never in production, never when a provider is set).
- The mobile number is stored but **not** verified (an emailed code can't prove a phone number;
  that would need an SMS provider).

## Seller dashboard (`/dashboard`, `/si/dashboard`)

- `/register?shop=<slug>` → sign in → `/dashboard/onboarding` wizard (name → link → WhatsApp →
  category/city → logo). One stall per user; it starts as `draft`.
- `/dashboard` overview + go-live checklist · `/dashboard/items` (drag or ↑/↓ to reorder, quick
  in-stock toggle, plan item limit) · `/dashboard/items/new`, `/dashboard/items/:id` ·
  `/dashboard/settings` (everything, incl. link change with a warning).
- Every mutation is a server action in [`app/[lang]/dashboard/actions.ts`](app/%5Blang%5D/dashboard/actions.ts):
  signed-in check → Zod → service in [`lib/services/`](lib/services) that scopes every query to the
  caller's own stall. Errors come back as codes, translated in `lib/i18n/dash-*.ts`.
- Rate limits (MongoDB, `ratelimits` collection with TTL): slug checks 40/min, upload signatures
  60/10 min, stall creation 10/10 min.

### Images (Cloudinary)

- Browser → `POST /api/cloudinary/sign` → uploads **straight to Cloudinary** (never through Vercel).
  Photos are shrunk on the phone to ≤1600px JPEG first.
- The signature pins the folder to `saappuwa/u/<userId>/<logo|cover|item>`; the server only
  accepts public_ids inside the caller's own folder. Only `public_id`s are stored.
- Delivery: `cldUrl()` in [`lib/cld-url.ts`](lib/cld-url.ts) (`f_auto,q_auto`, sized per slot).
- Replaced/removed images are deleted (signed destroy). No upload preset needed.
- Env: `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
  Without them the app runs, and the uploader says photo uploads aren't set up.

## Billing (`/dashboard/billing`)

```
draft ──choose plan──▶ pending_payment ──submit slip──▶ payment_submitted ──admin approves (Phase 5)──▶ active
                             ▲                                │                                         │
                             └──────── admin rejects ◀────────┘                    expiresAt passes ──▶ expired
```

- Seller picks a plan → sees the bank account + amount → says how they paid (**online transfer**
  or **bank deposit**) → uploads the slip (photo or PDF) with their name, reference number and
  date → payment `pending`. There is **no card/online payment gateway**: both ways are checked
  from the slip.
- The seller is told **"your shop goes live within 24 hours"** (pay page, after submitting, billing
  and dashboard). `GO_LIVE_HOURS` in `lib/constants.ts`; `/admin/payments` flags pending payments
  that have waited that long ("⏰ Waiting 30h").
- **Any admin or the super admin** can approve or reject (`can.reviewPayment`); approving makes the
  shop live at once. The Telegram alert also says online transfer / bank deposit.
- **Amount always comes from the plan on the server**, never the browser.
- One pending payment per shop (unique partial index `one_pending_per_stall`: race-safe).
- Bank reference: normalized (`bc 4471 22` → `BC447122`), unique among pending/approved payments.
  A rejected payment's reference can be reused (e.g. blurry slip → same transfer resubmitted).
- Renewals: a live shop **stays live** while its renewal payment is reviewed; expired shops go to
  `payment_submitted`. Suspended shops can't pay.
- Slips are Cloudinary **`type: authenticated`** (private), in `saappuwa/u/<userId>/slip`, never
  transformed. Sellers never get a URL; admins will view them via short-lived signed URLs (Phase 5).
- Rate limits: slip upload signatures 10/hour, payment submissions 5/hour (per seller).
- Bank details: `Setting` key `bank`, seeded by `npm run seed:bank`, edited by the super admin (Phase 5).
- **Stats** (`/dashboard/stats`): WhatsApp clicks per item and shop chats, last 7/30 days.
- After pulling this phase run `npm run db:indexes` (new payment indexes; the old
  `reference_1` index is replaced).

## Admin (`/admin`, English only)

| Page | Who | What |
|---|---|---|
| `/admin` | admin | pending payments, live shops, expiring in 7 days, new sellers this week |
| `/admin/payments` | admin | queue (pending oldest-first), slip, approve / reject with reason, duplicate-reference warnings, reviewer shown |
| `/admin/stalls` | admin | search + status filter, shop detail, suspend (reason) / unsuspend; **super:** permanent delete |
| `/admin/users` | admin | search, link to each user's shop |
| `/admin/plans` · `/admin/bank` · `/admin/admins` · `/admin/audit` | super admin | plan CRUD, bank account, admins list (read-only), full audit log |

- Non-admins and signed-out visitors get **404** on every admin URL (layout checks before
  anything streams); normal admins get 404 on super-admin pages. Every admin server action calls
  `authorize(<permission>)` itself, and writes an `AuditLog` entry.
- **Approve** = one transaction, idempotent (`findOneAndUpdate({ _id, status: "pending" })`):
  payment `approved`, shop `active` (suspended shops stay suspended), `planId` set,
  `expiresAt = max(now, expiresAt) + plan.durationDays`. Two admins clicking at once → one wins.
- **Reject** needs a reason. Shops waiting on that payment go back to `pending_payment` (the seller
  sees the reason); a live shop's rejected renewal leaves it live.
- **Unsuspend** restores from the facts: pending payment → `payment_submitted`, paid time left →
  `active`, past expiry → `expired`, never paid → `draft`.
- **Slips:** `/api/admin/slip/<paymentId>` (admins only) looks up the file format and redirects to a
  fresh **5-minute signed** Cloudinary download URL. No slip URL is ever stored or put in HTML.
- **Permanent delete** (super admin, type the shop link to confirm): shop, items, clicks and photos.
  Payments and the audit log are kept.
- Admins are still only added/removed with `npm run seed:admins` (no UI, by design).

## Explore, share kit, cron, Telegram

- **`/explore`** (EN + SI): live shops only (active and within the paid period; draft, unpaid,
  expired and suspended shops never appear). Category chips, city filter (cities that have live
  shops, case-insensitive), name search, 24 per page. Plain links + GET form: no client JS.
  Cached with the `explore` tag, refreshed on every shop change (`revalidateStallPages`).
- **Share kit** (`/dashboard/share`): copy link, share to WhatsApp / Facebook, and a printable
  **QR poster** (1080×1350 PNG) from `/api/share/qr` (`?download=1` to save). The QR is generated
  on the server (`qrcode-generator`, ~11 KB gz, never sent to the browser).
- **Expiry cron**: `vercel.json` runs `GET /api/cron/expire` daily at 00:00 Sri Lanka time
  (18:30 UTC). Vercel sends `Authorization: Bearer $CRON_SECRET`; without `CRON_SECRET` the job
  refuses to run. Live shops past `expiresAt` → `expired`, pages refreshed, one audit entry.
  Buyers already see such shops as closed before the job runs.
- **Orphan-upload cleanup** (same nightly run, after expiry, isolated from it): deletes Cloudinary
  images under `saappuwa/u/` that no shop, item or payment references (abandoned form photos,
  slips never submitted). Only files **older than 24 hours**; references re-checked right before
  deleting; any Cloudinary/DB error → nothing deleted. Scans ≤ 2,000 files per type per night and
  saves its position (`Setting` key `cloudinaryCleanup`), so big libraries are covered over
  several nights. Writes an `uploads.cleanup` audit entry when it deletes anything.
  Preview safely: `curl -H "Authorization: Bearer $CRON_SECRET" "https://saappuwa.com/api/cron/expire?dryRun=1"`
  (expiry still runs; cleanup only reports).
- **Telegram**: when a seller submits a payment, admins get a message (shop, seller, amount, plan,
  reference, link to `/admin/payments/<id>`). Sent with `after()`, i.e. after the seller's
  response, so a slow or failing Telegram never affects sellers. Setup: create a bot with
  @BotFather → `TELEGRAM_BOT_TOKEN`; add it to your admin group, send a message, read the group's
  `chat.id` from `https://api.telegram.org/bot<token>/getUpdates` → `TELEGRAM_CHAT_ID`.
- **SEO**: `/sitemap.xml` (landing pages + every live shop and item, with Sinhala alternates) and
  `/robots.txt` (blocks dashboard, admin, api, login).
- **Security headers** on every response: `X-Frame-Options: DENY`, `nosniff`, referrer policy,
  permissions policy, HSTS.

## Public shop pages

- `saappuwa.com/<shop>` and `saappuwa.com/<shop>/<item>` (Sinhala UI under `/si/…`). Only **live**
  shops (`active` and not past `expiresAt`) show anything; draft / unpaid / expired / suspended
  shops show "This shop is temporarily closed" with nothing about the shop, and are `noindex`.
  Capitalised links (`/Kamala-Cakes`) 308 to lowercase (`proxy.ts`).
- **WhatsApp:** `https://wa.me/<number>?text=…`. Message templates live in
  `lib/i18n/shop-{en,si}.ts` (`waItem`, `waShop`): English pages send English, Sinhala pages send Sinhala.
- **Clicks:** the button is a plain link (works without JS); on tap it calls the
  `logClickAction` server action (fire-and-forget). It checks the shop is live and the item is
  that shop's, and rate-limits per visitor (hashed IP, 30/hour/shop). `itemId` empty = the shop's
  "Chat on WhatsApp" button. Rows expire after 90 days.
- **Caching:** pages and share images are cached (ISR, 5 min) and the shop data is cached with
  the tag `shop:<slug>`. Every seller change calls `revalidateStallPages()`
  ([`lib/revalidate.ts`](lib/revalidate.ts)), so buyers see edits immediately. Anything later that
  changes a shop (admin approve/suspend, expiry cron) must call it too.
- **Share images** (`opengraph-image.tsx`): 1200×630 JPEG (~60–120 KB; re-encoded with `sharp`
  because WhatsApp skips large previews). The renderer can't shape Sinhala, so Sinhala names are left
  out of the image; the link preview shows the real title as text underneath.
- **Preview:** `/dashboard/preview` shows the seller their shop exactly as buyers will, whatever its
  status (clicks aren't logged there).
- Set `NEXT_PUBLIC_SITE_URL` (e.g. `https://saappuwa.com`): used in WhatsApp messages and canonical URLs.

## Data model

`models/`: `User` (shares the Auth.js `users` collection), `Stall`, `Item`, `Plan`, `Payment`,
`Setting` (`bank`), `Click` (TTL 90 days), `AuditLog`. Notable indexes: one stall per owner,
unique stall slug, item slug unique per stall, bank reference unique when present, payment queue
`{status, createdAt}`, expiry `{status, expiresAt}`.

Reserved slugs (can never be a stall): see [`lib/slug.ts`](lib/slug.ts) (includes `si`/`en`,
the language prefixes).

## Scripts

| Command | What it does |
|---|---|
| `npm run db:indexes` | sync all indexes (production skips auto-indexing; run after index changes) |
| `npm run seed:plans` | insert default plans if missing |
| `npm run seed:admins` | promote `SUPER_ADMIN_EMAIL` / `ADMIN_EMAILS` |
| `npm run seed:bank` | store the bank account from `BANK_*` (only if none yet; `-- --force` to replace) |

All scripts read `.env.local` (or the shell environment, e.g. on CI).

## Languages

English at `/`, Sinhala at `/si` (static pages per language). Strings live in
`lib/i18n/en.ts` and `lib/i18n/si.ts`; `proxy.ts` handles routing and the remembered choice.

## Deploy (Vercel)

1. Import the repo, add every variable from `.env.example`.
2. Add the production Google OAuth redirect URI (`https://saappuwa.com/api/auth/callback/google`).
3. After the first deploy: `npm run db:indexes && npm run seed:plans` against the production DB.

## Go-live checklist

- [ ] MongoDB Atlas cluster; `MONGODB_URI` set; Vercel IPs allowed in Network Access.
- [ ] `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`; Google OAuth redirect URI added.
- [ ] `NEXT_PUBLIC_SITE_URL=https://saappuwa.com` (WhatsApp messages, canonical URLs, sitemap).
- [ ] Cloudinary: `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
      Upload one photo and open one slip in `/admin/payments` to confirm.
- [ ] `npm run db:indexes` · `npm run seed:plans` · `npm run seed:bank` (or set bank in `/admin/bank`).
- [ ] `SUPER_ADMIN_EMAIL` / `ADMIN_EMAILS` → sign in once with Google → `npm run seed:admins`.
- [ ] `CRON_SECRET` set (Vercel → Settings → Environment Variables); check Vercel → Cron Jobs.
- [ ] `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`; submit a test payment and watch the group.
- [ ] Email: set SMTP_* (or Resend: verify the `saappuwa.com` domain, `RESEND_API_KEY`) + `EMAIL_FROM`, run `npm run test:email -- you@gmail.com`;
      register a test account and confirm the code arrives (check spam), then try "Forgot password?".
- [ ] Have a native speaker review `lib/i18n/si.ts`, `dash-si.ts`, `shop-si.ts`.
- [ ] Submit `https://saappuwa.com/sitemap.xml` in Google Search Console.

## Guides (with screenshots)

`docs/Saappuwa-Guide-EN.pdf` and `docs/Saappuwa-Guide-SI.pdf` (English and Sinhala): technical overview, how sellers register, roles and permissions, WhatsApp orders, monthly payment and deactivation, emails. Have a native speaker proof-read the Sinhala one.
