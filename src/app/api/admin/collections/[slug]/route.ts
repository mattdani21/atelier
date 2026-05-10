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
  const { title, copy, heroMediaUrl, publishedAt } = body

  const collection = await prisma.editorialCollection.update({
    where: { slug },
    data: {
      ...(title !== undefined && { title }),
      ...(copy !== undefined && { copy }),
      ...(heroMediaUrl !== undefined && { heroMediaUrl }),
      ...(publishedAt !== undefined && { publishedAt: publishedAt ? new Date(publishedAt) : null }),
    },
  })

  if (publishedAt) {
    logger.info("Collection published", { collectionId: collection.id })
  }

  return NextResponse.json({ collection })
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getSession()
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { slug } = await params
  await prisma.editorialCollection.delete({ where: { slug } })
  return NextResponse.json({ success: true })
}
