# Atelier — Work Log

## 2026-05-12

**Shipped:**
- P0.3 webhook idempotency fix: wrapped `processedWebhookEvent` insert + side effects in Prisma `$transaction`. Partial failures roll back so Stripe retries can re-process
- 8 type errors fixed across checkout, refund, auth, variants, and schema (commits 5ac5c77, 7865baa). Zero `src/` type errors remain under `tsc --noEmit -p tsconfig.build.json`
- GET /api/works fixed to serve published works for browse (was maker-only). Playwright config health URL updated to `/api/works`
- Local DB seeded with E2E test data (4 users, 2 makers, 2 works with variants/materials/media)
- Unit tests pass: 3/3 in `provenance.test.ts`

**Verified:**
- P1.2: Certificate PDF generated on shipment, QR codes, GCS upload, collector email, verification page
- P1.4: Admin refund route with Stripe reversal, cert voiding, emails to collector + all makers
- P1.5: 6-field standards enforced at publish API with structured 422 response

**Discovered:**
- E2E auth helper (`e2e/setup/auth.ts`) produces JWE cookies that Auth.js v5 rejects with 401. 1/22 tests pass (webhook idempotency — no auth needed). Root cause: `jose` JWE encryption parameters don't match Auth.js v5's session cookie format. Needs alignment with `lib/auth.ts` JWT callback shape

**Blocked:**
- P1.3 real services provisioning — awaiting Matt (see `docs/P1.3-provisioning.md`)
- E2E test full execution — blocked on auth helper fix then P1.3 infra
