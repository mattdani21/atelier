import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger, businessEvent } from "@/lib/logger"

/**
 * POST /api/admin/bulk/applications
 *
 * Batch admit or decline applications. Accepts { action: "admit" | "decline", ids: string[], reason?: string }
 */
export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 })

  const { action, ids, reason } = await req.json()

  if (!["admit", "decline"].includes(action) || !Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "action and ids[] required" }, { status: 400 })
  }

  const results = { admitted: 0, declined: 0, failed: 0, errors: [] as string[] }

  for (const id of ids) {
    try {
      const application = await prisma.makerApplication.findUnique({
        where: { id },
        include: { maker: true },
      })

      if (!application || application.status !== "SUBMITTED") {
        results.failed++
        results.errors.push(`${id}: not in SUBMITTED state`)
        continue
      }

      if (action === "admit") {
        await prisma.makerApplication.update({
          where: { id },
          data: {
            status: "ADMITTED",
            reviewedBy: session.user.id,
            decidedAt: new Date(),
            juryNotes: reason || "Batch admitted",
          },
        })
        await prisma.maker.update({
          where: { id: application.makerId },
          data: { status: "ONBOARDING", tier: "ADMITTED" },
        })
        results.admitted++

        businessEvent("maker.admitted", { makerId: application.makerId, reviewedBy: session.user.id })
      } else {
        await prisma.makerApplication.update({
          where: { id },
          data: {
            status: "DECLINED",
            reviewedBy: session.user.id,
            decidedAt: new Date(),
            juryNotes: reason || "Batch declined",
          },
        })
        await prisma.maker.update({
          where: { id: application.makerId },
          data: { status: "DECLINED" },
        })
        results.declined++

        businessEvent("maker.declined", { makerId: application.makerId, reviewedBy: session.user.id })
      }

      // Audit log
      await prisma.auditLog.create({
        data: {
          actorId: session.user.id,
          action: `maker.${action === "admit" ? "admitted" : "declined"}`,
          targetType: "maker",
          targetId: application.makerId,
          justification: reason || `Batch ${action}`,
        },
      })
    } catch (err: any) {
      results.failed++
      results.errors.push(`${id}: ${err.message}`)
    }
  }

  logger.info(`Batch ${action} complete`, results)
  return NextResponse.json(results)
}

/**
 * GET /api/admin/bulk/export
 *
 * Export makers, orders, or GMV as CSV.
 * Query params: type=makers|orders|gmv, format=csv
 */
export async function GET(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const type = searchParams.get("type") || "makers"

  let csv = ""
  let filename = ""

  switch (type) {
    case "makers": {
      const makers = await prisma.maker.findMany({
        include: { user: { select: { email: true, name: true } } },
        orderBy: { createdAt: "desc" },
      })

      csv = "Name,Email,Slug,Craft,Region,Tier,Status,Join Date\n"
      for (const m of makers) {
        csv += `"${m.user.name || ""}","${m.user.email}","${m.slug}","${m.craftCategory || ""}","${m.region || ""}","${m.tier}","${m.status}","${m.createdAt.toISOString()}"\n`
      }
      filename = "atelier-makers.csv"
      break
    }

    case "orders": {
      const orders = await prisma.order.findMany({
        include: {
          collector: { include: { user: { select: { email: true } } } },
          items: { include: { maker: { select: { slug: true } }, variant: { include: { work: { select: { title: true } } } } } },
        },
        orderBy: { createdAt: "desc" },
      })

      csv = "Order ID,Status,Collector Email,Items,Total,Date\n"
      for (const o of orders) {
        const items = o.items.map((i) => `${i.variant?.work?.title || "Work"} (${i.maker.slug})`).join("; ")
        csv += `"${o.id}","${o.status}","${o.collector?.user?.email || ""}","${items}","${(o.totalMinor / 100).toFixed(2)}","${o.createdAt.toISOString()}"\n`
      }
      filename = "atelier-orders.csv"
      break
    }

    case "gmv": {
      // GMV by maker
      const makers = await prisma.maker.findMany({
        include: {
          user: { select: { email: true, name: true } },
          orderItems: {
            where: { order: { status: { in: ["CONFIRMED", "IN_PROGRESS", "SHIPPED", "DELIVERED"] } } },
            select: { priceMinor: true },
          },
        },
      })

      csv = "Maker,Email,Craft,Orders,GMV\n"
      for (const m of makers) {
        const total = m.orderItems.reduce((sum, o) => sum + o.priceMinor, 0)
        csv += `"${m.user.name || ""}","${m.user.email}","${m.craftCategory || ""}","${m.orderItems.length}","${(total / 100).toFixed(2)}"\n`
      }
      filename = "atelier-gmv.csv"
      break
    }

    default:
      return NextResponse.json({ error: "Invalid type" }, { status: 400 })
  }

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}
