import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { updateProcessNotesSchema } from "@/lib/validators/work"

export async function PUT(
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
  const parsed = updateProcessNotesSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  // Upsert — one set of process notes per work
  const existing = await prisma.workProcessNote.findFirst({ where: { workId: work.id } })

  const notes = existing
    ? await prisma.workProcessNote.update({
        where: { id: existing.id },
        data: parsed.data,
      })
    : await prisma.workProcessNote.create({
        data: { workId: work.id, ...parsed.data },
      })

  return NextResponse.json({ processNotes: notes })
}
