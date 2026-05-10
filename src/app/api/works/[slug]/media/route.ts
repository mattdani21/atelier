import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { addMediaSchema } from "@/lib/validators/work"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { slug } = await params
  const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })
  if (!maker) return NextResponse.json({ error: "Not a maker" }, { status: 403 })

  const work = await prisma.work.findFirst({ where: { slug, makerId: maker.id } })
  if (!work) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const body = await req.json()
  const parsed = addMediaSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  // Get next position
  const maxPos = await prisma.workMedia.aggregate({
    where: { workId: work.id },
    _max: { position: true },
  })
  const position = (maxPos._max.position ?? -1) + 1

  const media = await prisma.workMedia.create({
    data: { workId: work.id, position, ...parsed.data },
  })

  return NextResponse.json({ media }, { status: 201 })
}
