import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { reviewApplicationSchema } from "@/lib/validators/application"
import { logger, businessEvent } from "@/lib/logger"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const parsed = reviewApplicationSchema.safeParse({ ...body, applicationId: id })
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  const application = await prisma.makerApplication.findUnique({
    where: { id },
    include: { maker: true },
  })

  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 })
  }

  if (application.status !== "SUBMITTED" && application.status !== "IN_REVIEW") {
    return NextResponse.json({ error: "Application already reviewed" }, { status: 409 })
  }

  const { decision, juryNotes } = parsed.data
  const newStatus = decision === "ADMITTED" ? "ADMITTED" : "DECLINED"
  const newTier = decision === "ADMITTED" ? "ADMITTED" : "APPLICANT"

  await prisma.$transaction([
    prisma.makerApplication.update({
      where: { id },
      data: {
        status: newStatus,
        juryNotes: juryNotes || null,
        reviewedBy: session.user.id,
        decidedAt: new Date(),
      },
    }),
    prisma.maker.update({
      where: { id: application.makerId },
      data: {
        status: decision === "ADMITTED" ? "ONBOARDING" : "DECLINED",
        tier: newTier,
      },
    }),
  ])

  businessEvent(
    decision === "ADMITTED" ? "maker.admitted" : "maker.declined",
    { makerId: application.makerId, applicationId: id }
  )

  logger.info(`Application ${decision.toLowerCase()}`, {
    applicationId: id,
    makerId: application.makerId,
    reviewedBy: session.user.id,
  })

  return NextResponse.json({
    status: newStatus,
    applicationId: id,
    makerId: application.makerId,
  })
}
