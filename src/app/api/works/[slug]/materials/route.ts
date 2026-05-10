import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { addMaterialSchema } from "@/lib/validators/work"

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
  const parsed = addMaterialSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  const material = await prisma.workMaterial.create({
    data: { workId: work.id, ...parsed.data },
  })

  return NextResponse.json({ material }, { status: 201 })
}

export async function DELETE(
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

  const { searchParams } = new URL(req.url)
  const materialId = searchParams.get("id")
  if (!materialId) return NextResponse.json({ error: "Missing material id" }, { status: 400 })

  await prisma.workMaterial.deleteMany({
    where: { id: materialId, workId: work.id },
  })

  return NextResponse.json({ success: true })
}
