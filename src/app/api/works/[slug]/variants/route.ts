import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { createVariantSchema } from "@/lib/validators/work"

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
  const parsed = createVariantSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  // Note: attributes is a Prisma Json field — Zod produces Record<string,string>
  // which is runtime-compatible but TypeScript can't match Prisma's branded InputJsonValue.
  // Prisma accepts this at runtime; cast through any to satisfy the compiler.
  const variant = await prisma.workVariant.create({
    data: {
      workId: work.id,
      ...parsed.data,
    } as any,
  })

  return NextResponse.json({ variant }, { status: 201 })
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
  const variantId = searchParams.get("id")
  if (!variantId) return NextResponse.json({ error: "Missing variant id" }, { status: 400 })

  await prisma.workVariant.deleteMany({
    where: { id: variantId, workId: work.id },
  })

  return NextResponse.json({ success: true })
}
