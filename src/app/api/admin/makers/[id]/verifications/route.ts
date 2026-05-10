import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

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
  const { kind, evidenceUrl, notes } = body

  if (!["IDENTITY", "WORKSHOP_VISIT", "MATERIALS_SOURCING", "SUSTAINABILITY"].includes(kind)) {
    return NextResponse.json({ error: "Invalid verification kind" }, { status: 400 })
  }

  const verification = await prisma.makerVerification.upsert({
    where: { makerId_kind: { makerId: id, kind } },
    create: {
      makerId: id,
      kind,
      verifiedAt: new Date(),
      evidenceUrl,
      notes,
    },
    update: {
      verifiedAt: new Date(),
      evidenceUrl,
      notes,
    },
  })

  logger.info("Maker verification updated", {
    makerId: id,
    kind,
    verifiedBy: session.user.id,
  })

  return NextResponse.json({ verification })
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const { searchParams } = new URL(req.url)
  const kind = searchParams.get("kind")

  if (!kind) return NextResponse.json({ error: "kind required" }, { status: 400 })

  await prisma.makerVerification.deleteMany({
    where: { makerId: id, kind: kind as any },
  })

  return NextResponse.json({ success: true })
}
