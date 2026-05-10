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
  const { title, bodyMarkdown, heroMediaUrl, makerId } = body

  if (!title || !bodyMarkdown) {
    return NextResponse.json({ error: "title and bodyMarkdown required" }, { status: 400 })
  }

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")

  const story = await prisma.story.create({
    data: { title, slug, bodyMarkdown, heroMediaUrl, makerId },
  })

  logger.info("Story created", { storyId: story.id, userId: session.user.id })
  return NextResponse.json({ story }, { status: 201 })
}

export async function GET() {
  const session = await getSession()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const stories = await prisma.story.findMany({
    include: { maker: { select: { slug: true } } },
    orderBy: { updatedAt: "desc" },
  })

  return NextResponse.json({ stories })
}
