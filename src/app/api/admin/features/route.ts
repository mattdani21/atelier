import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await req.json()
  const { kind, targetId, scheduledFor } = body

  if (!kind || !["MAKER_OF_THE_MONTH", "DISPATCH", "EDITORIAL"].includes(kind)) {
    return NextResponse.json({ error: "Invalid kind" }, { status: 400 })
  }

  const slug = `${kind.toLowerCase()}-${Date.now().toString(36)}`

  const feature = await prisma.feature.create({
    data: {
      kind,
      slug,
      targetId,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
    },
  })

  logger.info("Feature created", { featureId: feature.id, kind })
  return NextResponse.json({ feature }, { status: 201 })
}

export async function GET() {
  const session = await getSession()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const features = await prisma.feature.findMany({
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ features })
}

export async function PATCH(req: Request) {
  const session = await getSession()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await req.json()
  const { id, publishedAt } = body

  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })

  const feature = await prisma.feature.update({
    where: { id },
    data: { publishedAt: publishedAt ? new Date(publishedAt) : new Date() },
  })

  logger.info("Feature published", { featureId: id })
  return NextResponse.json({ feature })
}
