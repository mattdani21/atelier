/**
 * Maker analytics — P3.1
 *
 * Tracks page views, computes daily rollups, and exposes analytics
 * for maker dashboards. All Postgres-based — no external analytics stack.
 */
import { prisma } from "@/lib/prisma"

/**
 * Track a page view. Called from work pages and maker profiles.
 * Fire-and-forget — doesn't block the response.
 */
export async function trackPageView(params: {
  path: string
  workId?: string
  makerId?: string
  referrer?: string
}) {
  prisma.pageView
    .create({
      data: {
        path: params.path,
        workId: params.workId,
        makerId: params.makerId,
        referrer: params.referrer?.slice(0, 500),
      },
    })
    .catch(() => {}) // Never fail the page load for analytics
}

/**
 * Roll up today's analytics for a maker.
 * Should be called periodically (cron) or lazily when the maker views their dashboard.
 */
export async function rollupMakerAnalytics(makerId: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  // Count today's views
  const views = await prisma.pageView.count({
    where: {
      makerId,
      createdAt: { gte: today },
    },
  })

  // Count unique visitors (by referrer hash — approximate)
  const uniqueResult = await prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
    `SELECT COUNT(DISTINCT referrer) as count FROM page_views
     WHERE maker_id = $1 AND created_at >= $2`,
    makerId,
    today,
  )
  const uniqueVisitors = Number(uniqueResult[0]?.count || 0)

  // Today's follows
  const follows = await prisma.follow.count({
    where: {
      makerId,
      createdAt: { gte: today },
    },
  })

  // Today's orders + revenue
  const orders = await prisma.orderItem.findMany({
    where: {
      makerId,
      order: { createdAt: { gte: today }, status: { not: "CANCELLED" } },
    },
    select: { priceMinor: true },
  })

  const orderCount = orders.length
  const revenueMinor = orders.reduce((sum, o) => sum + o.priceMinor, 0)
  const conversionRate = views > 0 ? orderCount / views : 0

  // Upsert daily rollup
  await prisma.makerAnalyticsDaily.upsert({
    where: { makerId_date: { makerId, date: today } },
    create: {
      makerId,
      date: today,
      views,
      uniqueVisitors,
      follows,
      orders: orderCount,
      revenueMinor,
      conversionRate,
    },
    update: {
      views,
      uniqueVisitors,
      follows,
      orders: orderCount,
      revenueMinor,
      conversionRate,
    },
  })

  return { views, uniqueVisitors, follows, orders: orderCount, revenueMinor, conversionRate }
}

/**
 * Get analytics for a maker over a date range.
 */
export async function getMakerAnalytics(
  makerId: string,
  days: number = 30,
) {
  const since = new Date()
  since.setDate(since.getDate() - days)
  since.setHours(0, 0, 0, 0)

  const daily = await prisma.makerAnalyticsDaily.findMany({
    where: { makerId, date: { gte: since } },
    orderBy: { date: "asc" },
  })

  // Aggregate totals
  const totals = daily.reduce(
    (acc, d) => ({
      views: acc.views + d.views,
      follows: acc.follows + d.follows,
      orders: acc.orders + d.orders,
      revenueMinor: acc.revenueMinor + d.revenueMinor,
    }),
    { views: 0, follows: 0, orders: 0, revenueMinor: 0 },
  )

  // Top referrers
  const referrers = await prisma.$queryRawUnsafe<Array<{ referrer: string; count: bigint }>>(
    `SELECT referrer, COUNT(*) as count FROM page_views
     WHERE maker_id = $1 AND created_at >= $2 AND referrer IS NOT NULL AND referrer != ''
     GROUP BY referrer ORDER BY count DESC LIMIT 10`,
    makerId,
    since,
  )

  // Most-viewed works
  const topWorks = await prisma.$queryRawUnsafe<Array<{ work_id: string; count: bigint }>>(
    `SELECT work_id, COUNT(*) as count FROM page_views
     WHERE maker_id = $1 AND created_at >= $2 AND work_id IS NOT NULL
     GROUP BY work_id ORDER BY count DESC LIMIT 5`,
    makerId,
    since,
  )

  const workDetails = await prisma.work.findMany({
    where: { id: { in: topWorks.map((w) => w.work_id) } },
    select: { id: true, title: true, slug: true },
  })

  const topWorksWithTitles = topWorks.map((w) => ({
    workId: w.work_id,
    views: Number(w.count),
    title: workDetails.find((d) => d.id === w.work_id)?.title || "Unknown",
    slug: workDetails.find((d) => d.id === w.work_id)?.slug || "",
  }))

  return {
    daily,
    totals,
    referrers: referrers.map((r) => ({ referrer: r.referrer, count: Number(r.count) })),
    topWorks: topWorksWithTitles,
  }
}
