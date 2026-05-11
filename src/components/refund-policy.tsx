/**
 * RefundPolicy — P1.4
 *
 * Displays the applicable refund policy at checkout based on item type.
 * Shown as a compact summary that collectors can expand for details.
 */
export function RefundPolicy({
  editionKind,
  commissionMode = false,
}: {
  editionKind: "ONE_OF_ONE" | "LIMITED" | "OPEN" | "MADE_TO_ORDER"
  commissionMode?: boolean
}) {
  if (commissionMode) {
    return <CommissionPolicy />
  }

  if (editionKind === "MADE_TO_ORDER") {
    return <MTOPolicy />
  }

  return <StockedPolicy />
}

function StockedPolicy() {
  return (
    <div className="border border-border rounded-lg p-4 bg-surface-raised text-sm">
      <h4 className="font-medium text-foreground mb-2">Return Policy</h4>
      <ul className="space-y-1.5 text-muted-foreground">
        <li>• 14-day return window from delivery</li>
        <li>• Item must be in original condition</li>
        <li>• Return shipping at buyer&apos;s expense</li>
        <li>• Refund processed after maker inspection</li>
      </ul>
    </div>
  )
}

function MTOPolicy() {
  return (
    <div className="border border-border rounded-lg p-4 bg-surface-raised text-sm">
      <h4 className="font-medium text-foreground mb-2">Made-to-Order Policy</h4>
      <ul className="space-y-1.5 text-muted-foreground">
        <li>• 48-hour cancellation window from order</li>
        <li>• Full refund if cancelled within 48 hours</li>
        <li>• Non-refundable after the maker begins work</li>
        <li>• Each piece is made specifically for you</li>
      </ul>
      <p className="mt-3 text-xs text-muted-foreground italic">
        This item is made to order. The maker sources materials and begins work
        specifically for your order. The 48-hour window allows you to change your
        mind before production begins.
      </p>
    </div>
  )
}

function CommissionPolicy() {
  return (
    <div className="border border-border rounded-lg p-4 bg-surface-raised text-sm">
      <h4 className="font-medium text-foreground mb-2">Commission Policy</h4>
      <ul className="space-y-1.5 text-muted-foreground">
        <li>• Paid in milestones — you approve each stage</li>
        <li>• Completed milestones are non-refundable</li>
        <li>• In-progress milestone: 50% refund if cancelled</li>
        <li>• Pending milestones: fully refundable</li>
        <li>• Maker cancellation: full refund of all paid milestones</li>
      </ul>
      <p className="mt-3 text-xs text-muted-foreground italic">
        Commissions are collaborative. You and the maker agree on milestones
        before work begins. Payment is released per milestone as each stage
        is completed and approved.
      </p>
    </div>
  )
}

/**
 * Dispute resolution policy — shown in order detail and commission pages.
 */
export function DisputePolicy() {
  return (
    <div className="border border-border rounded-lg p-4 bg-surface-raised text-sm">
      <h4 className="font-medium text-foreground mb-2">Dispute Resolution</h4>
      <ol className="space-y-1.5 text-muted-foreground list-decimal list-inside">
        <li>Discuss directly with the maker/collector via in-platform messaging (5 business days)</li>
        <li>Escalate to Atelier review — admin evaluates evidence and makes a binding decision (5 business days)</li>
        <li>For disputes under R10,000 (~$550), Atelier&apos;s decision is final</li>
        <li>Above that threshold: external arbitration per Terms of Service</li>
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">
        Atelier represents makers in chargeback disputes with card networks,
        providing transaction records, messages, and delivery evidence.
      </p>
    </div>
  )
}
