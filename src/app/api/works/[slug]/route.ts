import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { updateWorkSchema } from "@/lib/validators/work"
import { logger } from "@/lib/logger"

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
  if (!maker) return NextResponse.json({ error: "Not a maker" }, { status: 403 })

  const work = await prisma.work.findFirst({ where: { slug, makerId: maker.id } })
  if (!work) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const body = await req.json()
  const parsed = updateWorkSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  const updated = await prisma.work.update({
    where: { id: work.id },
    data: {
      ...parsed.data,
      publishedAt: parsed.data.status === "PUBLISHED" && work.status !== "PUBLISHED" ? new Date() : undefined,
    },
  })

  if (parsed.data.status === "PUBLISHED" && work.status !== "PUBLISHED") {
    logger.info("Work published", { workId: work.id, makerId: maker.id })
  }

  return NextResponse.json({ work: updated })
}
