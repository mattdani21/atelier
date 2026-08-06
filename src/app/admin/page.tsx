import { prisma } from "@/lib/prisma"
import { formatCurrency } from "@/lib/utils"

export const dynamic = "force-dynamic"

export default async function AdminDashboardPage() {
  const now = new Date()
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

  // Fetch all metrics in parallel
  const [
    applicationCount,
    makersByTier,
    gmvThisWeek,
    gmvLastWeek,
    openCommissions,
    pendingRefunds,
    totalOrders,
    activeConversations,
  ] = await Promise.all([
    // Applications in queue
    prisma.makerApplication.count({ where: { status: "SUBMITTED" } }),

    // Makers by tier
    prisma.maker.groupBy({ by: ["tier"], _count: true }),

    // GMV this week (orders confirmed this week)
    prisma.order.aggregate({
      _sum: { totalMinor: true },
      where: {
        status: { in: ["CONFIRMED", "IN_PROGRESS", "SHIPPED", "DELIVERED"] },
        createdAt: { gte: weekAgo },
      },
    }),

    // GMV last week (for comparison)
    prisma.order.aggregate({
      _sum: { totalMinor: true },
      where: {
        status: { in: ["CONFIRMED", "IN_PROGRESS", "SHIPPED", "DELIVERED"] },
        createdAt: {
          gte: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
          lt: weekAgo,
        },
      },
    }),

    // Open commissions
    prisma.commission.count({
      where: { status: { in: ["SUBMITTED", "PROPOSED", "ACCEPTED", "IN_PROGRESS"] } },
    }),

    // Pending refunds / disputed orders
    prisma.order.count({ where: { status: "DISPUTED" } }),

    // Total orders
    prisma.order.count(),

    // Active conversations (messages in last 24h)
    prisma.conversation.count({
      where: {
        messages: { some: { createdAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) } } },
      },
    }),
  ])

  const gmvAllTime = (await prisma.order.aggregate({
    _sum: { totalMinor: true },
    where: { status: { in: ["CONFIRMED", "IN_PROGRESS", "SHIPPED", "DELIVERED"] } },
  }))._sum.totalMinor || 0

  const gmvWeekly = gmvThisWeek._sum.totalMinor || 0
  const gmvPrevious = gmvLastWeek._sum.totalMinor || 0
  const gmvChange = gmvPrevious > 0
    ? ((gmvWeekly - gmvPrevious) / gmvPrevious * 100).toFixed(1)
    : null

  const tierCounts: Record<string, number> = {}
  for (const row of makersByTier) { tierCounts[row.tier] = row._count }

  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl mb-1">Atelier</h1>
        <p className="text-sm text-muted-foreground mb-8">
          {new Date().toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>

        {/* KPI row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <MetricCard
            label="Applications"
            value={applicationCount}
            href="/admin/applications"
            variant={applicationCount > 0 ? "warning" : "neutral"}
          />
          <MetricCard
            label="GMV this week"
            value={formatCurrency(gmvWeekly)}
            href="/admin/orders"
            variant="neutral"
            trend={gmvChange ? `${gmvChange}%` : undefined}
          />
          <MetricCard
            label="Open commissions"
            value={openCommissions}
            href="/admin/commissions"
            variant="neutral"
          />
          <MetricCard
            label="Pending refunds"
            value={pendingRefunds}
            href="/admin/orders"
            variant={pendingRefunds > 0 ? "warning" : "neutral"}
          />
        </div>

        {/* Detail panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Makers by tier */}
          <div className="border border-border rounded-lg p-5">
            <h3 className="text-sm font-medium mb-4">Makers by Tier</h3>
            <div className="space-y-3">
              <TierRow label="Master" count={tierCounts["MASTER"] || 0} color="bg-amber-500" />
              <TierRow label="Established" count={tierCounts["ESTABLISHED"] || 0} color="bg-blue-500" />
              <TierRow label="Admitted" count={tierCounts["ADMITTED"] || 0} color="bg-green-500" />
              <TierRow label="Applicants" count={tierCounts["APPLICANT"] || 0} color="bg-gray-400" />
            </div>
            <a href="/admin/makers" className="text-xs text-muted-foreground hover:text-foreground mt-3 inline-block">
              View all makers →
            </a>
          </div>

          {/* Quick stats */}
          <div className="border border-border rounded-lg p-5">
            <h3 className="text-sm font-medium mb-4">Platform Activity</h3>
            <div className="space-y-3">
              <StatRow label="Total orders" value={totalOrders} />
              <StatRow
                label="Active conversations (24h)"
                value={activeConversations}
              />
              <StatRow
                label="Listed makers"
                value={(tierCounts["MASTER"] || 0) + (tierCounts["ESTABLISHED"] || 0) + (tierCounts["ADMITTED"] || 0)}
              />
              <StatRow label="GMV all-time" value={formatCurrency(gmvAllTime)} />
            </div>
          </div>
        </div>

        {/* Quick links */}
        <div className="mt-8 border-t border-border pt-6">
          <h3 className="text-sm font-medium mb-3">Quick Actions</h3>
          <div className="flex flex-wrap gap-3">
            <a href="/admin/applications" className="text-sm px-4 py-2 border border-border rounded-md hover:bg-surface-raised transition-colors">
              Review applications
            </a>
            <a href="/admin/editorial" className="text-sm px-4 py-2 border border-border rounded-md hover:bg-surface-raised transition-colors">
              Manage editorial
            </a>
            <a href="/admin/testimonials" className="text-sm px-4 py-2 border border-border rounded-md hover:bg-surface-raised transition-colors">
              Moderate testimonials
            </a>
            <a href="/admin/invites" className="text-sm px-4 py-2 border border-border rounded-md hover:bg-surface-raised transition-colors">
              Issue invites
            </a>
          </div>
        </div>
      </div>
    </main>
  )
}

// ─── Sub-components ──────────────────────────────────────────

function MetricCard({
  label,
  value,
  href,
  variant,
  trend,
}: {
  label: string
  value: string | number
  href: string
  variant: "neutral" | "warning"
  trend?: string
}) {
  return (
    <a href={href} className="block border border-border rounded-lg p-4 hover:bg-surface-raised transition-colors">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <p className={`text-2xl font-medium ${variant === "warning" ? "text-amber-600" : "text-foreground"}`}>
        {value}
      </p>
      {trend && (
        <p className={`text-xs mt-1 ${trend.startsWith("-") ? "text-red-500" : "text-green-600"}`}>
          {trend.startsWith("-") ? "↓" : "↑"} {trend} vs last week
        </p>
      )}
    </a>
  )
}

function TierRow({ label, count, color }: { label: string; count: number; color: string }) {
  const max = 20
  const width = Math.min((count / max) * 100, 100)
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm w-24 text-muted-foreground">{label}</span>
      <div className="flex-1 bg-surface-raised rounded-full h-2 overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${width}%` }} />
      </div>
      <span className="text-sm font-medium w-8 text-right">{count}</span>
    </div>
  )
}

function StatRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  )
}
