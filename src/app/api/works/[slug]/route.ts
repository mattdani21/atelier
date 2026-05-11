import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { updateWorkSchema } from "@/lib/validators/work"
import { checkListingStandards, hasAdminOverride } from "@/lib/listing-standards"
import { logger, businessEvent } from "@/lib/logger"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const work = await prisma.work.findFirst({
    where: { slug },
    include: {
      maker: { select: { id: true, slug: true, region: true, craftCategory: true, tier: true, portraitUrl: true } },
      variants: true,
      materials: true,
      media: { orderBy: { position: "asc" } },
      processNotes: { take: 1 },
    },
  })

  if (!work || work.status === "DRAFT") {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  return NextResponse.json({ work })
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { slug } = await params
  const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })
  const isAdmin = session.user.role === "ADMIN"

  // Allow admins to edit any work; makers can only edit their own
  let work
  if (isAdmin) {
    work = await prisma.work.findFirst({ where: { slug } })
  } else {
    if (!maker) return NextResponse.json({ error: "Not a maker" }, { status: 403 })
    work = await prisma.work.findFirst({ where: { slug, makerId: maker.id } })
  }

  if (!work) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const body = await req.json()
  const parsed = updateWorkSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  // ── P1.5: Listing standards enforcement ────────────────────
  const isPublishing = parsed.data.status === "PUBLISHED" && work.status !== "PUBLISHED"

  if (isPublishing) {
    // Check listing standards
    const report = await checkListingStandards(work.id)

    // Check for admin override (P1.5 clause 3)
    let adminOverride = false
    let overrideReason: string | undefined

    if (!report.canPublish) {
      const override = await hasAdminOverride(work.id)
      if (override.overridden) {
        adminOverride = true
        overrideReason = override.reason
      }
    }

    if (!report.canPublish && !adminOverride) {
      return NextResponse.json(
        {
          error: "Listing standards not met",
          standards: report,
        },
        { status: 422 }
      )
    }

    // If admin override was used, log that we're publishing despite failures
    if (adminOverride) {
      logger.info("Work published with admin override", {
        workId: work.id,
        reason: overrideReason,
      })
    }
  }

  const updated = await prisma.work.update({
    where: { id: work.id },
    data: {
      ...parsed.data,
      publishedAt: isPublishing ? new Date() : work.publishedAt,
    },
  })

  if (isPublishing) {
    businessEvent("work.published", { workId: work.id, makerId: work.makerId })
    logger.info("Work published", { workId: work.id, makerId: maker?.id || work.makerId })
  }

  return NextResponse.json({
    work: updated,
    standards: isPublishing
      ? await checkListingStandards(work.id)
      : undefined,
  })
}
