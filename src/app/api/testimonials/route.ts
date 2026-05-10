import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

// POST — submit a testimonial (collector → maker)
export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const collector = await prisma.collector.findUnique({
    where: { userId: session.user.id },
  })

  if (!collector) return NextResponse.json({ error: "No collector profile" }, { status: 404 })

  const body = await req.json()
  const { makerId, body: testimonialBody } = body

  if (!makerId || !testimonialBody) {
    return NextResponse.json({ error: "makerId and body required" }, { status: 400 })
  }

  // Verify the collector has purchased from this maker
  const hasPurchased = await prisma.orderItem.findFirst({
    where: {
      makerId,
      order: { collectorId: collector.id, status: { in: ["SHIPPED", "DELIVERED"] } },
    },
  })

  if (!hasPurchased) {
    return NextResponse.json(
      { error: "You can only write a testimonial for a maker you've purchased from" },
      { status: 403 }
    )
  }

  // Check for existing testimonial
  const existing = await prisma.testimonial.findFirst({
    where: { makerId, collectorId: collector.id },
  })

  if (existing) {
    return NextResponse.json({ error: "You've already submitted a testimonial for this maker" }, { status: 409 })
  }

  const testimonial = await prisma.testimonial.create({
    data: {
      makerId,
      collectorId: collector.id,
      body: testimonialBody,
      moderated: false,
      displayed: false,
    },
  })

  logger.info("Testimonial submitted", {
    testimonialId: testimonial.id,
    makerId,
    collectorId: collector.id,
  })

  return NextResponse.json({ testimonial }, { status: 201 })
}

// GET — get testimonials for a maker (public — only moderated + displayed)
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const makerId = searchParams.get("makerId")

  if (!makerId) return NextResponse.json({ error: "makerId required" }, { status: 400 })

  const testimonials = await prisma.testimonial.findMany({
    where: { makerId, moderated: true, displayed: true },
    include: {
      collector: { select: { publicHandle: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({
    testimonials: testimonials.map((t) => ({
      id: t.id,
      body: t.body,
      collectorName: t.collector.publicHandle || "A collector",
      createdAt: t.createdAt,
    })),
  })
}
