import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getSession()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { slug } = await params
  const body = await req.json()
  const { title, bodyMarkdown, heroMediaUrl, makerId, publishedAt } = body

  const story = await prisma.story.update({
    where: { slug },
    data: {
      ...(title !== undefined && { title }),
      ...(bodyMarkdown !== undefined && { bodyMarkdown }),
      ...(heroMediaUrl !== undefined && { heroMediaUrl }),
      ...(makerId !== undefined && { makerId }),
      ...(publishedAt !== undefined && { publishedAt: publishedAt ? new Date(publishedAt) : null }),
    },
  })

  if (publishedAt) logger.info("Story published", { storyId: story.id })
  return NextResponse.json({ story })
}
