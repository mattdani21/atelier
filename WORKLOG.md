# Atelier — Work Log

## 2026-05-12

**Shipped:**
- P0.3 webhook idempotency fix: wrapped `processedWebhookEvent` insert + side effects in Prisma transaction. Partial failures now roll back so Stripe retries can re-process.

**Completed:**
- P0 audit: P0.1 (cart constraint) ✅, P0.2 (CI type check) ✅, P0.3 (idempotency with transaction) ✅, P0.4 (typed platform fee) ✅
- P1.1 audit: 22 E2E tests across 5 files parse cleanly, CI job configured

**Blocked:**
- P1.3 real services provisioning — awaiting Matt to create Cloud SQL, Stripe, Resend, GCS, Sentry, Cloud Run accounts (see `docs/P1.3-provisioning.md`)
- E2E tests cannot run until DATABASE_URL and AUTH_SECRET configured in CI

**Decisions needed from Matt:**
- None currently — P1.4 refund policy was resolved in prior commit
