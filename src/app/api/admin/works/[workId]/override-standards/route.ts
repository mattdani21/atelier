import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger, businessEvent } from "@/lib/logger"
import { z } from "zod"

const overrideSchema = z.object({
  reason: z.string().min(10, "Justification must be at least 10 characters"),
})

/**
 * POST /api/admin/works/[workId]/override-standards
 *
 * Admin-only. Overrides failing listing standards for a work so it can be
 * published despite not meeting one or more checks. The override is logged
 * to the audit_log table with the admin's justification.
 *
 * This is a surgical override — it doesn't change the work, just marks it
 * as eligible for publishing. The maker still needs to hit Publish.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ workId: string }> }
) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 })
  }

  const { workId } = await params

  // Verify work exists
  const work = await prisma.work.findUnique({ where: { id: workId } })
  if (!work) {
    return NextResponse.json({ error: "Work not found" }, { status: 404 })
  }

  // Parse justification
  const body = await req.json()
  const parsed = overrideSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Justification required", details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  // Log the override
  await prisma.auditLog.create({
    data: {
      actorId: session.user.id,
      action: "standards.override",
      targetType: "work",
      targetId: workId,
      justification: parsed.data.reason,
    },
  })

  businessEvent("standards.override", {
    workId,
    workTitle: work.title,
    adminId: session.user.id,
    reason: parsed.data.reason,
  })

  logger.info("Listing standards overridden by admin", {
    workId,
    adminId: session.user.id,
    reason: parsed.data.reason,
  })

  return NextResponse.json({
    overridden: true,
    workId,
  })
}

/**
 * DELETE /api/admin/works/[workId]/override-standards
 *
 * Admin-only. Removes a standards override. The work returns to normal
 * enforcement on the next publish attempt.
 */
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ workId: string }> }
) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 })
  }

  const { workId } = await params

  // Soft-delete: mark the override log entry as revoked
  const override = await prisma.auditLog.findFirst({
    where: {
      action: "standards.override",
      targetType: "work",
      targetId: workId,
    },
    orderBy: { createdAt: "desc" },
  })

  if (!override) {
    return NextResponse.json({ error: "No active override" }, { status: 404 })
  }

  // Log the revocation
  await prisma.auditLog.create({
    data: {
      actorId: session.user.id,
      action: "standards.override.revoked",
      targetType: "work",
      targetId: workId,
      justification: "Override revoked by admin",
      metadata: { previousOverrideId: override.id },
    },
  })

  return NextResponse.json({ overridden: false, workId })
}
