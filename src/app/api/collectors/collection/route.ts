import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

// PATCH — opt in/out of public collection
export async function PATCH(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { publicCollectionOptIn } = body

  const collector = await prisma.collector.findUnique({
    where: { userId: session.user.id },
  })

  if (!collector) {
    return NextResponse.json({ error: "No collector profile" }, { status: 404 })
  }

  const updated = await prisma.collector.update({
    where: { id: collector.id },
    data: { publicCollectionOptIn },
  })

  logger.info("Collector collection visibility updated", {
    collectorId: collector.id,
    optIn: publicCollectionOptIn,
  })

  return NextResponse.json({ collector: updated })
}

// GET — get collection visibility status
export async function GET() {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const collector = await prisma.collector.findUnique({
    where: { userId: session.user.id },
    select: { publicCollectionOptIn: true, publicHandle: true },
  })

  return NextResponse.json({ collector })
}
