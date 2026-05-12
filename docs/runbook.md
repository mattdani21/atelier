# Atelier — Operational Runbook

Last updated: 2026-05-12

## How to roll back a deploy

```bash
# List revisions to find the previous good one
gcloud run revisions list --service atelier-prod --region us-central1 --limit 5

# Roll back to previous revision
gcloud run services update-traffic atelier-prod \
  --region us-central1 \
  --to-revisions=PREVIOUS_REVISION=100
```

Cloud Run serves the previous revision at 100% traffic automatically when a deploy fails (workflow uses `--no-traffic` then shifts traffic only after health check passes).

## How to replay a missed Stripe webhook

1. Go to Stripe Dashboard → Developers → Events
2. Find the event by type (`checkout.session.completed`, etc.)
3. Click "Resend" to replay to the registered webhook endpoint

If the event ID was already processed, the idempotency guard (`processedWebhookEvent` table + `$transaction`) will safely no-op.

## How to manually re-issue a provenance certificate

If GCS upload fails during the shipment flow:

```bash
# 1. Find the order
npx tsx -e "
import { prisma } from './src/lib/prisma'
const order = await prisma.order.findUnique({ where: { id: 'ORDER_ID' }, include: { items: { include: { variant: { include: { work: true } } } } } })
console.log(JSON.stringify(order, null, 2))
"

# 2. Generate certificate manually
npx tsx scripts/reissue-certificate.ts --order-id ORDER_ID
```

The `scripts/reissue-certificate.ts` script (to be created) calls `generateProvenanceCertificate` from `src/lib/provenance.ts` and uploads to GCS.

## How to mark a maker as paused

```sql
-- Pause a maker (prevents new listings and purchases)
UPDATE makers SET status = 'PAUSED' WHERE slug = 'MAKER_SLUG';

-- Log the action
INSERT INTO audit_logs (id, "actorId", action, "targetType", "targetId", justification)
VALUES (gen_random_uuid(), 'ADMIN_USER_ID', 'maker.paused', 'maker',
  (SELECT id FROM makers WHERE slug = 'MAKER_SLUG'), 'Manual pause — reason here');

-- To resume:
UPDATE makers SET status = 'LIVE' WHERE slug = 'MAKER_SLUG';
```

## How to refund outside the admin UI

If the admin UI is broken, refund directly via Stripe + manual DB update:

```bash
npx tsx scripts/emergency-refund.ts --order-id ORDER_ID --amount-minor 150000 --reason "Emergency refund — UI down"
```

The script (to be created):
1. Fetches the order and validates state
2. Creates a Stripe refund with `reverse_transfer: true`
3. Updates order status to `CANCELLED`
4. Voids certificates
5. Writes audit log entry

## How to read the audit log

```sql
-- Recent audit events
SELECT "createdAt", action, "targetType", "targetId", "actorId", justification
FROM audit_logs
ORDER BY "createdAt" DESC
LIMIT 20;

-- Filter by action type
SELECT * FROM audit_logs WHERE action = 'order.refunded' ORDER BY "createdAt" DESC;

-- Filter by target
SELECT * FROM audit_logs WHERE "targetId" = 'ORDER_ID' ORDER BY "createdAt" DESC;
```

| Action | Meaning |
|--------|---------|
| `order.refunded` | Full or partial refund processed |
| `standards.override` | Admin overrode listing standards |
| `maker.paused` | Maker account suspended |
| `maker.tier_changed` | Maker tier updated |
| `application.reviewed` | Maker application accepted/rejected |

## Escalation

| Priority | Who | How |
|----------|-----|-----|
| P1 — site down, payments failing | Matt Dani | Call/Signal |
| P2 — degraded (email bounce, slow DB) | Matt Dani | Telegram DM |
| P3 — cosmetic, non-blocking | File issue in repo | GitHub Issues |

## Backup restoration

```bash
# 1. Create a new instance from backup
gcloud sql backups restore BACKUP_ID \
  --restore-instance=atelier-prod-restore \
  --backup-instance=atelier-prod

# 2. Point staging at the restored instance
gcloud run deploy atelier-staging \
  --set-env-vars="DATABASE_URL=postgresql://atelier:PASSWORD@/atelier?host=/cloudsql/PROJECT:us-central1:atelier-prod-restore" \
  ...

# 3. Verify orders read correctly
curl https://staging-url/api/health

# 4. Destroy the restore instance when done
gcloud sql instances delete atelier-prod-restore
```
