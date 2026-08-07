import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth-utils"
import { generateInviteCode } from "@/lib/invites"
import { createInviteSchema } from "@/lib/validators/invite"
import { logger } from "@/lib/logger"

// GET /api/admin/invites — list invite codes with usage (ADMIN only)
export async function GET() {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 })
  }

  const invites = await prisma.inviteCode.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { _count: { select: { redemptions: true } } },
  })

  return NextResponse.json({ invites })
}

// POST /api/admin/invites — issue one or more invite codes (ADMIN only)
export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = createInviteSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 422 },
    )
  }

  const { role, maxUses, expiresInDays, count } = parsed.data
  const expiresAt = expiresInDays
    ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000)
    : null

  const codes = await prisma.$transaction(
    Array.from({ length: count }, () =>
      prisma.inviteCode.create({
        data: {
          code: generateInviteCode(),
          role,
          maxUses,
          expiresAt,
          createdById: session.user.id,
        },
      }),
    ),
  )

  logger.info("Invite codes issued", {
    count,
    role,
    maxUses,
    byUserId: session.user.id,
  })

  return NextResponse.json(
    {
      invites: codes.map((c) => ({
        id: c.id,
        code: c.code,
        role: c.role,
        maxUses: c.maxUses,
        usedCount: c.usedCount,
        expiresAt: c.expiresAt,
      })),
    },
    { status: 201 },
  )
}
