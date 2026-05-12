# Atelier — Status Report

**Last updated:** 2026-05-12

## P0 — Stop the Bleeding ✅ COMPLETE

| Item | Status | Notes |
|------|--------|-------|
| P0.1 Multi-maker splits | ✅ | Cart single-maker constraint enforced; multi-maker returns 409 with confirmation prompt |
| P0.2 Type checker in CI | ✅ | `tsc --noEmit` + `tsc --noEmit -p tsconfig.build.json` run in CI. `ignoreBuildErrors` still in next.config per P0.2 note (Auth.js v5 + Next 16) |
| P0.3 Webhook idempotency | ✅ | Wrapped in Prisma transaction; partial failures roll back processed marker |
| P0.4 Typed platform fee | ✅ | `platformFeeBps` on Maker model, default 1200, read per-order in checkout |

## P1 — Pre-Launch Blockers

| Item | Status | Notes |
|------|--------|-------|
| P1.1 E2E money path tests | ✅ Code complete | 22 tests across 5 files. Need staging DB + CI secrets to run |
| P1.2 PDF provenance certs | ✅ | pdf-lib generator, verify page, QR codes, certificate email |
| P1.3 Real services | 📋 Awaiting Matt | Provisioning guide at `docs/P1.3-provisioning.md` |
| P1.4 Refund flow | ✅ | Full/partial refunds, Stripe reversal, cert voiding, audit logging, refund policy component |
| P1.5 Listing standards | ✅ | Standards validator (≥4 images, ≥3 materials, hours, lead time, story ≥150 chars), publish-readiness API, admin overrides |

## P2 — Hardening

Not started — blocked on P1 completion.

## P3 — Post-Launch Polish

Not started.

## P4 — Stretch / v2

Not started.

## Gaps Discovered

- Only 1 unit test exists (`src/lib/__tests__/provenance.test.ts`) — most libraries lack unit tests. CI job `test` runs vitest but has little to run.
- WORKLOG.md was missing — created today.
- STATUS.md was missing — created today.

## Decisions Needed from Matt

- None currently pending.
