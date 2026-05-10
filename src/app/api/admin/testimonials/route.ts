import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

export async function GET() {
  const session = await getSession()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const testimonials = await prisma.testimonial.findMany({
    where: { moderated: false },
    include: {
      maker: { select: { slug: true } },
      collector: { select: { publicHandle: true } },
    },
    orderBy: { createdAt: "asc" },
  })

  return NextResponse.json({ testimonials })
}

export async function PATCH(req: Request) {
  const session = await getSession()
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await req.json()
  const { testimonialId, action } = body // action: "approve" | "reject"

  if (!testimonialId || !["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "testimonialId and action required" }, { status: 400 })
  }

  if (action === "approve") {
    await prisma.testimonial.update({
      where: { id: testimonialId },
      data: { moderated: true },
    })

    logger.info("Testimonial approved", { testimonialId })
  } else {
    await prisma.testimonial.delete({
      where: { id: testimonialId },
    })

    logger.info("Testimonial rejected and deleted", { testimonialId })
  }

  return NextResponse.json({ success: true })
}
