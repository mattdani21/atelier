import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getSession()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { slug } = await params
  const body = await req.json()
  const { workId, caption } = body

  if (!workId) return NextResponse.json({ error: "workId required" }, { status: 400 })

  const collection = await prisma.editorialCollection.findUnique({ where: { slug } })
  if (!collection) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // Verify work exists and is published
  const work = await prisma.work.findUnique({ where: { id: workId } })
  if (!work || work.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Work not found or not published" }, { status: 404 })
  }

  // Get next position
  const maxPos = await prisma.editorialCollectionItem.aggregate({
    where: { collectionId: collection.id },
    _max: { position: true },
  })
  const position = (maxPos._max.position ?? -1) + 1

  const item = await prisma.editorialCollectionItem.create({
    data: { collectionId: collection.id, workId, position, caption },
  })

  return NextResponse.json({ item }, { status: 201 })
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
  const { searchParams } = new URL(req.url)
  const itemId = searchParams.get("id")
  if (!itemId) return NextResponse.json({ error: "id required" }, { status: 400 })

  const collection = await prisma.editorialCollection.findUnique({ where: { slug } })
  if (!collection) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.editorialCollectionItem.deleteMany({
    where: { id: itemId, collectionId: collection.id },
  })

  return NextResponse.json({ success: true })
}
