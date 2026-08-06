import { NextResponse } from "next/server"
import { getSession, guestDenied } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { proposeCommissionSchema } from "@/lib/validators/commission"
import { logger, businessEvent } from "@/lib/logger"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const denied = guestDenied(session)
  if (denied) return denied

  const { id } = await params
  const commission = await prisma.commission.findUnique({
    where: { id },
    include: {
      maker: { select: { slug: true, stripeAccountId: true } },
      collector: { select: { publicHandle: true } },
    },
  })

  if (!commission) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ commission })
}

// Maker: propose terms / accept / decline
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const denied = guestDenied(session)
  if (denied) return denied

  const { id } = await params
  const body = await req.json()
  const { action } = body // "propose" | "accept" | "decline" | "complete"

  // Collectors can accept; makers do everything else
  const isCollectorAction = action === "accept"
  const maker = isCollectorAction ? null : await prisma.maker.findUnique({ where: { userId: session.user.id } })
  if (!isCollectorAction && !maker) return NextResponse.json({ error: "Not a maker" }, { status: 403 })

  const commission = await prisma.commission.findUnique({ where: { id } })
  if (!commission) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // Collectors can only accept their own commissions
  if (isCollectorAction) {
    const collector = await prisma.collector.findUnique({ where: { userId: session.user.id } })
    if (!collector || commission.collectorId !== collector.id) {
      return NextResponse.json({ error: "Not your commission" }, { status: 403 })
    }
  } else if (commission.makerId !== maker!.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  let update: any = {}
  let event: string | null = null

  switch (action) {
    case "propose": {
      const parsed = proposeCommissionSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
      }
      update = {
        status: "PROPOSED",
        totalMinor: parsed.data.totalMinor,
        currency: parsed.data.currency,
        milestones: parsed.data.milestones,
      }
      event = "commission.terms_proposed"
      break
    }
    case "accept": {
      if (commission.status !== "PROPOSED") {
        return NextResponse.json({ error: "Commission must be in PROPOSED state" }, { status: 400 })
      }
      update = { status: "ACCEPTED" }
      event = "commission.accepted"
      break
    }
    case "decline": {
      update = { status: "DECLINED" }
      event = "commission.declined"
      break
    }
    case "complete": {
      if (commission.status !== "ACCEPTED" && commission.status !== "IN_PROGRESS") {
        return NextResponse.json({ error: "Commission must be ACCEPTED or IN_PROGRESS" }, { status: 400 })
      }
      update = { status: "DELIVERED" }
      event = "commission.delivered"
      break
    }
    default:
      return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  }

  const updated = await prisma.commission.update({
    where: { id },
    data: update,
  })

  if (event) {
    businessEvent(event, { commissionId: id, makerId: maker?.id || commission.makerId })
  }

  logger.info(`Commission ${action}`, { commissionId: id })
  return NextResponse.json({ commission: updated })
}
