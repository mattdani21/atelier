# STATE

## Current state

P0 complete ✅, P1 code-complete/verified ✅, M1.4 done ✅, M2 (invite-only) complete ✅ (per `git log`):

- **P0:** multi-maker cart split enforced (409 + confirm prompt), type checker in CI, transactional webhook idempotency, typed `platformFeeBps` (default 1200) on Maker
- **P1:** 29/29 E2E tests pass across 6 files (`e2e/`: purchase, purchase-failures, multi-maker-cart, commission, commission-failures, invites) — auth helper fixed in `e2e/setup/auth.ts` (commit 74f67c8); 75 unit tests across `src/lib/__tests__/` (contact-guard, listing-standards, refunds, provenance, invites); PDF provenance certificates (pdf-lib + QR + GCS + `/verify/[hash]`); refund flow with Connect transfer reversal + cert voiding; 6-field listing standards at publish with structured 422
- **M2 — invite-only access:** `InviteCode`/`InviteRedemption` models; admin issuance API (`POST/GET /api/admin/invites`) + `/admin/invites` UI; public redemption (`POST /api/invites/redeem`, atomic maxUses guard, role upgrades only); magic-link provider refuses to email uninvited addresses (`sendVerificationRequest` gate in `src/lib/auth.ts`); role gates in middleware (dashboard = MAKER/CURATOR/ADMIN, purchase surfaces = any non-GUEST) and `guestDenied()` in the purchase/maker API routes; sign-in page redeems the code before requesting the link; 7 new E2E tests
- **Build fix:** `npm run build` was broken on main (Stripe instantiated at module scope → `Neither apiKey nor config.authenticator provided` during route-data collection). Stripe is now lazily constructed via `getStripe()` in `src/lib/stripe.ts` — production builds pass again (local + CI + Docker).
- **Deploy:** `Dockerfile` (multi-stage, standalone Next.js output) + `docker-compose.yml` (Postgres 17); `.github/workflows/` = `ci.yml` (lint/type/build/unit/e2e with Postgres service), `deploy-staging.yml` (auto-deploy main → Cloud Run, 0% traffic → health gate → 100%), `deploy-prod.yml` (tag + approval gate)
- **Stack:** Next.js 16 (App Router), React 19, Prisma + Postgres, Auth.js v5 magic link (Resend), Stripe Connect, Tailwind v4, shadcn/ui, Sentry

## Broken / incomplete

- `STATUS.md` (2026-05-12) and `WORKLOG.md` (2026-05-12) are stale: they report "1/22 E2E pass" and "only 1 unit test", but commits 74f67c8/2edb842 completed P1 (22/22 E2E, 63 unit tests) and 6c73676 added Docker — none reflected
- Lint is not clean on main: pre-existing `@typescript-eslint/no-explicit-any` errors across e2e specs, admin consoles, and seeds (CI runs lint but it has been red; M2 adds zero new ones)
- ~~`.github/workflows/deploy.yml` is a legacy GCP_SA_KEY-based deploy that also triggers on every main push~~ — removed (M1.4): `deploy-staging.yml` is the single main-push workflow; `deploy-prod.yml` handles tagged releases
- P1.3 real services not provisioned — `docs/P1.3-provisioning.md` has exact gcloud/console commands for all 7 services, awaiting Matt
- P2 (rate limiting, image moderation, backups, audit hardening, staging seed, dashboard) code-complete but never exercised; P3/P4 not started
- Cart UX gap (STATUS.md): cart cleared at checkout-session creation, so abandoned Stripe checkouts lose the cart and the order stays PENDING until session-expiry webhook
- Schema is applied via `prisma db push` only — there is no `prisma/migrations/` directory, so the `npx prisma migrate deploy` step in both deploy workflows is a no-op; a migration baseline is needed before staging/prod deploys can apply schema changes reliably

## Blockers

- P1.3 provisioning is blocked on Matt (credentials/decisions; guide in `docs/P1.3-provisioning.md`) — nothing can deploy to staging until the GCP services, GitHub vars (`GCP_WIP`, `GCP_SA`, `GCR_HOST`, `GCP_PROJECT`, `GCP_REGION`) and Cloud Run secrets (`atelier-staging-db-url`, `atelier-auth-secret`, `atelier-stripe-secret`, `atelier-stripe-webhook`, `atelier-resend-key`) exist
- Stripe Connect live-mode keys + onboarding accounts required before real payouts can be verified

## Test command

`npx prisma generate && npm test` (vitest unit) — `npx prisma generate` needs `DATABASE_URL` in env (any value works for unit tests; the generated client is gitignored). Full suite: `npm run test:e2e` (Playwright; `npm run test:e2e:full` = seed + E2E). CI also runs `npm run lint`, `npx tsc --noEmit`, `npx tsc --noEmit -p tsconfig.build.json`, `npm run build`.

> Verified 2026-08-06 (orchestrator Step-4): 63/63 unit tests pass after `prisma generate`.
> The bare `npm test` command cannot pass on a fresh clone without the generate step.

## Run command

`npm run dev` — http://localhost:3000 (first: `cp .env .env.local`, `npm install`, `npx prisma generate`, `npx prisma db push`)
