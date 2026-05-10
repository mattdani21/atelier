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
  const { title, copy, heroMediaUrl } = body

  if (!title) return NextResponse.json({ error: "title required" }, { status: 400 })

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")

  const collection = await prisma.editorialCollection.create({
    data: { title, slug, copy, heroMediaUrl },
  })

  logger.info("Collection created", { collectionId: collection.id, userId: session.user.id })
  return NextResponse.json({ collection }, { status: 201 })
}

export async function GET() {
  const session = await getSession()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const collections = await prisma.editorialCollection.findMany({
    include: { _count: { select: { items: true } } },
    orderBy: { updatedAt: "desc" },
  })

  return NextResponse.json({ collections })
}
