import { NextResponse } from "next/server"
import { getSession, guestDenied } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { submitCommissionSchema } from "@/lib/validators/commission"
import { logger, businessEvent } from "@/lib/logger"

// POST — submit a commission brief
export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const denied = guestDenied(session)
  if (denied) return denied

  const collector = await prisma.collector.findUnique({ where: { userId: session.user.id } })
  if (!collector) return NextResponse.json({ error: "No collector profile" }, { status: 404 })

  const body = await req.json()
  const parsed = submitCommissionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  // Verify maker exists and accepts commissions
  const maker = await prisma.maker.findUnique({ where: { id: parsed.data.makerId } })
  if (!maker || maker.status !== "LIVE") {
    return NextResponse.json({ error: "Maker not found" }, { status: 404 })
  }
  if (!maker.acceptsCommissions) {
    return NextResponse.json({ error: "This maker does not accept commissions" }, { status: 400 })
  }

  const commission = await prisma.commission.create({
    data: {
      collectorId: collector.id,
      makerId: parsed.data.makerId,
      brief: parsed.data.brief,
      referenceUrls: parsed.data.referenceUrls || [],
      budgetBand: parsed.data.budgetBand,
      status: "SUBMITTED",
    },
  })

  businessEvent("commission.submitted", { commissionId: commission.id, makerId: maker.id })
  logger.info("Commission submitted", { commissionId: commission.id })

  return NextResponse.json({ commission }, { status: 201 })
}

// GET — list commissions (collector or maker view)
export async function GET(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const denied = guestDenied(session)
  if (denied) return denied

  const { searchParams } = new URL(req.url)
  const role = searchParams.get("role") || "collector"

  if (role === "maker") {
    const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })
    if (!maker) return NextResponse.json({ error: "Not a maker" }, { status: 403 })

    const commissions = await prisma.commission.findMany({
      where: { makerId: maker.id },
      include: {
        collector: { select: { publicHandle: true } },
      },
      orderBy: { updatedAt: "desc" },
    })
    return NextResponse.json({ commissions })
  }

  const collector = await prisma.collector.findUnique({ where: { userId: session.user.id } })
  if (!collector) return NextResponse.json({ commissions: [] })

  const commissions = await prisma.commission.findMany({
    where: { collectorId: collector.id },
    include: {
      maker: { select: { slug: true } },
    },
    orderBy: { updatedAt: "desc" },
  })

  return NextResponse.json({ commissions })
}
