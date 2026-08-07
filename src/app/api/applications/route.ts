import { NextResponse } from "next/server"
import { getSession, guestDenied } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { submitApplicationSchema } from "@/lib/validators/application"
import { logger, businessEvent } from "@/lib/logger"
import { sendEmail } from "@/lib/email"
import { ApplicationReceivedEmail } from "@/emails/application-received"
import { RateLimiters } from "@/lib/rate-limiter"

export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const denied = guestDenied(session)
  if (denied) return denied

  // ── P2.1: Rate limiting — 3 applications per day ───────────
  const rateCheck = await RateLimiters.applicationSubmit(session.user.id)
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many applications. Please wait before submitting again." },
      { status: 429, headers: { "Retry-After": String(rateCheck.retryAfterSeconds) } }
    )
  }

  const body = await req.json()
  const parsed = submitApplicationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  // Check if user already has a maker account or pending application
  const existing = await prisma.maker.findUnique({
    where: { userId: session.user.id },
    include: { application: true },
  })

  if (existing) {
    if (existing.status === "DECLINED") {
      // Allow re-application — delete old application
      if (existing.application) {
        await prisma.makerApplication.delete({ where: { makerId: existing.id } })
      }
      // Update existing maker record
      await prisma.makerApplication.create({
        data: {
          makerId: existing.id,
          payload: parsed.data,
          status: "SUBMITTED",
        },
      })
      await prisma.maker.update({
        where: { id: existing.id },
        data: { status: "SUBMITTED" },
      })
      logger.info("Application resubmitted", { makerId: existing.id })
      return NextResponse.json({ status: "submitted", makerId: existing.id })
    }
    return NextResponse.json(
      { error: "You already have an application or maker account" },
      { status: 409 }
    )
  }

  // Create maker + application in transaction
  const slug = parsed.data.workshopName
    ? parsed.data.workshopName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
    : `maker-${session.user.id.slice(-8)}`

  const maker = await prisma.maker.create({
    data: {
      userId: session.user.id,
      slug,
      craftCategory: parsed.data.craftCategory,
      tier: "APPLICANT",
      status: "SUBMITTED",
      application: {
        create: {
          payload: parsed.data,
          status: "SUBMITTED",
        },
      },
    },
    include: { application: true },
  })

  // Update user role to APPLICANT (MAKER role after admission)
  await prisma.user.update({
    where: { id: session.user.id },
    data: { role: "MAKER" },
  })

  logger.info("Application submitted", { makerId: maker.id })

  // Send confirmation email
  sendEmail({
    to: parsed.data.email,
    subject: "Your application to Atelier has been received",
    react: ApplicationReceivedEmail({
      makerName: parsed.data.fullName,
      craftCategory: parsed.data.craftCategory,
    }),
  }).catch(() => {}) // fire-and-forget

  businessEvent("application.submitted", { makerId: maker.id, craft: parsed.data.craftCategory })

  return NextResponse.json({
    status: "submitted",
    makerId: maker.id,
    applicationId: maker.application!.id,
  })
}

export async function GET(req: Request) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const denied = guestDenied(session)
  if (denied) return denied

  const maker = await prisma.maker.findUnique({
    where: { userId: session.user.id },
    include: { application: true },
  })

  if (!maker) {
    return NextResponse.json({ status: "none" })
  }

  return NextResponse.json({
    status: maker.status,
    makerId: maker.id,
    application: maker.application ? {
      id: maker.application.id,
      status: maker.application.status,
      submittedAt: maker.application.createdAt,
    } : null,
  })
}
