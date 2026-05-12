import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { createWorkSchema } from "@/lib/validators/work"
import { logger } from "@/lib/logger"

export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })
  if (!maker || maker.status !== "LIVE") {
    return NextResponse.json({ error: "Maker account not live" }, { status: 403 })
  }

  const body = await req.json()
  const parsed = createWorkSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  // Auto-generate slug
  const slug = parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    + "-" + Date.now().toString(36)

  const work = await prisma.work.create({
    data: {
      makerId: maker.id,
      slug,
      title: parsed.data.title,
      description: parsed.data.description,
      editionKind: parsed.data.editionKind,
      editionSize: parsed.data.editionSize,
      leadTimeDays: parsed.data.leadTimeDays,
      status: "DRAFT",
    },
  })

  logger.info("Work created", { workId: work.id, makerId: maker.id })
  return NextResponse.json({ work }, { status: 201 })
}

export async function GET(req: Request) {
  const session = await getSession()

  // Browse: return published works (any authenticated user, including collectors)
  // Makers see their own works; collectors/admins see all published works
  const maker = session?.user?.id
    ? await prisma.maker.findUnique({ where: { userId: session.user.id } })
    : null

  const where = maker
    ? { makerId: maker.id }  // Maker dashboard: all their works
    : { status: "PUBLISHED" as const }  // Browse: only published works

  const works = await prisma.work.findMany({
    where,
    include: {
      maker: { select: { id: true, slug: true, region: true, craftCategory: true } },
      variants: { select: { id: true, priceMinor: true, currency: true, stock: true } },
      media: { orderBy: { position: "asc" }, take: 1 },
    },
    orderBy: { publishedAt: "desc" },
  })

  return NextResponse.json({ works })
}
