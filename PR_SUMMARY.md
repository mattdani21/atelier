# M1.4 — Remove legacy deploy.yml

## What

Deleted `.github/workflows/deploy.yml` — the legacy GCP_SA_KEY-based deploy workflow.

## Why

- It triggered on **every push to main**, exactly like `deploy-staging.yml`, and deployed to a *third* service name (`atelier`) — so a push to main would fire two deploy workflows targeting different Cloud Run services with no clear owner.
- It used `secrets.GCP_SA_KEY` (long-lived service-account key) instead of Workload Identity Federation (`vars.GCP_WIP`/`GCP_SA`) used by staging and prod.
- It passed secrets as plain env vars (`DATABASE_URL`, `AUTH_SECRET`, `STRIPE_SECRET_KEY`) instead of Secret Manager references.
- The secrets it consumes (`GCP_PROJECT_ID`, `GCP_SA_KEY`, `DATABASE_URL`, …) are not part of the provisioning list in `docs/P1.3-provisioning.md`, so it would fail at auth on the first main push anyway.

After this change, deploy responsibilities are unambiguous:

- **`ci.yml`** — lint/type/build/unit/e2e on every PR + main
- **`deploy-staging.yml`** — the single auto-deploy on main push (Cloud Run `atelier-staging`, 0% → health gate → 100%)
- **`deploy-prod.yml`** — tagged `v*` releases with environment approval gate (Cloud Run `atelier-prod`, gradual shift)

## How tested

No runtime code touched — workflow removal only. `STATE.md` updated to reflect the removal. CI (lint/type/build/tests) is unaffected and runs on this PR.
