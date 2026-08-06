# Goal

Launch Atelier as the invite-only marketplace where craftspeople sell their work

## Roadmap

### M1 — Staging deploy live

- [ ] Provision the 7 real services per `docs/P1.3-provisioning.md` (Cloud Run, Cloud SQL, GCS, Sentry, Resend, Stripe Connect, secrets) and record the results back in STATUS.md
- [ ] Set the GitHub vars/secrets the workflows consume (`GCP_WIP`, `GCP_SA`, `GCR_HOST`, `GCP_PROJECT`, `GCP_REGION`, `atelier-staging-db-url`, `atelier-auth-secret`, `atelier-stripe-secret`, `atelier-stripe-webhook`, `atelier-resend-key`)
- [ ] Verify `.github/workflows/deploy-staging.yml` auto-deploys on push to main and the health gate (`/api/health`) passes before the traffic shift
- [ ] Resolve the duplicate legacy `.github/workflows/deploy.yml` (GCP_SA_KEY-based, also triggers on main) so staging and prod deploys are unambiguous
*Definition of done:* a push to main results in one green staging deploy; the staging URL serves `/api/health` = 200 and a seeded browse page.

### M2 — Invite-only access flow

- [x] Implement invite-code issuance (admin) and redemption, gating sign-up at `src/app/apply/` and `src/app/sign-in/` so no one can register without an invite
- [x] Enforce role gates (GUEST/COLLECTOR/MAKER/CURATOR/ADMIN) on browse, purchase, and maker surfaces in `src/middleware.ts` and the API routes
- [x] Add E2E coverage: invite redemption happy path + rejected self-signup, in `e2e/` (invites.spec.ts, 7 tests)
*Definition of done:* self-service registration without an invite returns a clear rejection; a redeemed invite produces the expected role; E2E suite stays 22/22 or grows. **→ 29/29.**

### M3 — Maker onboarding

- [ ] Build the application → review → approval flow for makers (admin review surface, status emails via Resend)
- [ ] Wire Stripe Connect account creation + onboarding links into the maker dashboard, with per-maker `platformFeeBps` applied at checkout
- [ ] Ship the maker dashboard basics: listing management, sales/commission views, payout status
- [ ] E2E test: a newly approved maker can complete Stripe Connect onboarding and publish a standards-compliant listing
*Definition of done:* a maker can go from invitation to a live, purchasable listing entirely through the app; platform fee is charged and visible.

### M4 — Payments verification

- [ ] Verify multi-maker split constraint, commission auth, `OrderItem` status transitions, and webhook idempotency (P0.3, transactional) against a real Stripe test account, not just mocks
- [ ] Exercise refund flow (P1.4: Stripe reversal + Connect transfer reversal, certificate voiding, audit log) end-to-end including maker emails
- [ ] Fix the cart UX gap noted in STATUS.md: cart is cleared at checkout-session creation, so abandoned checkouts lose the cart while the order sits PENDING until the session-expiry webhook
- [ ] Confirm the E2E money-path suite (5 files in `e2e/`) runs green in CI on every PR
*Definition of done:* a full purchase → shipment → refund cycle passes against a real Stripe test account with correct money movements for every maker involved.

### M5 — Launch

- [ ] Run the `docs/runbook.md` drills (rollback, refund, webhook replay) against staging and fix anything that fails
- [ ] Deploy production via `.github/workflows/deploy-prod.yml` (tag + approval gate) and verify Sentry error tracking, health checks, and the provenance certificate flow
- [ ] Set up the invite waitlist / early-collector program and seed the first maker cohort
- [ ] Update STATUS.md, WORKLOG.md, and README to reflect shipped state (all three currently predate P1 completion)
*Definition of done:* a tagged release is live in production serving real purchases; rollback drill passed; launch checklist in STATUS.md is fully checked.
