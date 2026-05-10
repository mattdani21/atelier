import { prisma } from "@/lib/prisma"
import { logger, businessEvent } from "@/lib/logger"

/**
 * Tier requirements (from spec §5.4):
 *
 * ADMITTED  — passed jury (set by admin on application review)
 * ESTABLISHED — ≥5 completed sales, ≥3 months active, no unresolved disputes
 * MASTER   — invite-only; admin overrides
 */

const ESTABLISHED_MIN_SALES = 5
const ESTABLISHED_MIN_MONTHS = 3

export async function evaluateMakerTier(makerId: string) {
  const maker = await prisma.maker.findUnique({
    where: { id: makerId },
    include: {
      _count: { select: { orderItems: true } },
    },
  })

  if (!maker) return
  if (maker.tier === "MASTER") return // MASTER is invite-only, never auto-downgrade
  if (maker.tier === "APPLICANT") return // Not yet admitted

  const now = new Date()

  // Count completed orders for this maker
  const completedOrders = await prisma.orderItem.count({
    where: {
      makerId,
      order: { status: { in: ["SHIPPED", "DELIVERED"] } },
    },
  })

  // Check active months
  const activeMonths = monthsBetween(maker.createdAt, now)

  // Check for disputes
  const disputeCount = await prisma.orderItem.count({
    where: {
      makerId,
      order: { status: "DISPUTED" },
    },
  })

  const eligibleForEstablished =
    completedOrders >= ESTABLISHED_MIN_SALES &&
    activeMonths >= ESTABLISHED_MIN_MONTHS &&
    disputeCount === 0

  if (eligibleForEstablished && maker.tier === "ADMITTED") {
    await prisma.maker.update({
      where: { id: makerId },
      data: { tier: "ESTABLISHED" },
    })

    businessEvent("maker.tier_promoted", {
      makerId,
      from: "ADMITTED",
      to: "ESTABLISHED",
      completedOrders,
      activeMonths,
    })

    logger.info("Maker promoted to ESTABLISHED", {
      makerId,
      completedOrders,
      activeMonths,
    })
  }
}

function monthsBetween(start: Date, end: Date): number {
  return (
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth())
  )
}

/**
 * Admin override: manually set tier. MASTER is invite-only.
 * Downgrading is allowed (e.g., for suspended makers).
 */
export async function setMakerTier(
  makerId: string,
  tier: "ADMITTED" | "ESTABLISHED" | "MASTER",
  adminId: string
) {
  const maker = await prisma.maker.findUnique({ where: { id: makerId } })
  if (!maker) throw new Error("Maker not found")

  const oldTier = maker.tier

  await prisma.maker.update({
    where: { id: makerId },
    data: { tier },
  })

  businessEvent("maker.tier_override", {
    makerId,
    from: oldTier,
    to: tier,
    adminId,
  })

  logger.info(`Maker tier changed by admin`, {
    makerId,
    from: oldTier,
    to: tier,
    adminId,
  })
}
