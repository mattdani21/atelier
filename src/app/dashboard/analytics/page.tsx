import { requireRole } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { getMakerAnalytics, rollupMakerAnalytics } from "@/lib/analytics"
import { formatCurrency } from "@/lib/utils"

export const dynamic = "force-dynamic"

export default async function AnalyticsPage() {
  const session = await requireRole("MAKER")
  const maker = await prisma.maker.findUniqueOrThrow({ where: { userId: session.user.id } })

  // Roll up today's stats
  const today = await rollupMakerAnalytics(maker.id)

  // Get 30-day analytics
  const analytics = await getMakerAnalytics(maker.id, 30)

  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl mb-1">Analytics</h1>
        <p className="text-sm text-muted-foreground mb-8">Last 30 days</p>

        {/* KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <KpiCard label="Views" value={analytics.totals.views} />
          <KpiCard label="Follows" value={analytics.totals.follows} />
          <KpiCard label="Orders" value={analytics.totals.orders} />
          <KpiCard label="Revenue" value={formatCurrency(analytics.totals.revenueMinor)} />
        </div>

        {/* Today's snapshot */}
        <div className="border border-border rounded-lg p-5 mb-8">
          <h3 className="text-sm font-medium mb-4">Today</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Views</p>
              <p className="text-lg font-medium">{today.views}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Conversion</p>
              <p className="text-lg font-medium">{(today.conversionRate * 100).toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Revenue</p>
              <p className="text-lg font-medium">{formatCurrency(today.revenueMinor)}</p>
            </div>
          </div>
        </div>

        {/* Top works */}
        <div className="border border-border rounded-lg p-5 mb-8">
          <h3 className="text-sm font-medium mb-4">Most Viewed Works</h3>
          {analytics.topWorks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No views yet. Share your work to get started.</p>
          ) : (
            <div className="space-y-3">
              {analytics.topWorks.map((w) => (
                <div key={w.workId} className="flex items-center justify-between">
                  <div>
                    <a href={`/works/${w.slug}`} className="text-sm hover:text-foreground transition-colors">
                      {w.title}
                    </a>
                  </div>
                  <span className="text-sm text-muted-foreground">{w.views} views</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Daily views sparkline */}
        <div className="border border-border rounded-lg p-5">
          <h3 className="text-sm font-medium mb-4">Daily Views</h3>
          <div className="flex items-end gap-1 h-24">
            {analytics.daily.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data yet</p>
            ) : (
              analytics.daily.map((d) => {
                const maxViews = Math.max(...analytics.daily.map((x) => x.views), 1)
                const height = (d.views / maxViews) * 100
                return (
                  <div
                    key={d.date.toISOString()}
                    className="flex-1 relative group"
                    title={`${d.date.toLocaleDateString()}: ${d.views} views`}
                  >
                    <div
                      className="w-full bg-foreground/20 rounded-sm hover:bg-foreground/40 transition-colors"
                      style={{ height: `${Math.max(height, 2)}%` }}
                    />
                  </div>
                )
              })
            )}
          </div>
          <div className="flex justify-between mt-2">
            <span className="text-xs text-muted-foreground">
              {analytics.daily[0]?.date.toLocaleDateString("en-ZA", { day: "numeric", month: "short" }) || ""}
            </span>
            <span className="text-xs text-muted-foreground">
              {analytics.daily[analytics.daily.length - 1]?.date.toLocaleDateString("en-ZA", { day: "numeric", month: "short" }) || ""}
            </span>
          </div>
        </div>

        {/* Referrers */}
        {analytics.referrers.length > 0 && (
          <div className="border border-border rounded-lg p-5 mt-8">
            <h3 className="text-sm font-medium mb-4">Top Referrers</h3>
            <div className="space-y-2">
              {analytics.referrers.map((r) => (
                <div key={r.referrer} className="flex justify-between text-sm">
                  <span className="text-muted-foreground truncate max-w-[300px]">{r.referrer || "Direct"}</span>
                  <span>{r.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

function KpiCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border border-border rounded-lg p-4">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <p className="text-2xl font-medium">{value}</p>
    </div>
  )
}
