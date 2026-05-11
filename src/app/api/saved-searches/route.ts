import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const savedSearchSchema = z.object({
  query: z.string().min(1),
  filters: z.object({
    craft: z.string().optional(),
    region: z.string().optional(),
    material: z.string().optional(),
    priceMin: z.number().optional(),
    priceMax: z.number().optional(),
  }),
  notifyEmail: z.boolean().default(true),
})

// POST — save a search
export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const collector = await prisma.collector.findUnique({ where: { userId: session.user.id } })
  if (!collector) return NextResponse.json({ error: "Not a collector" }, { status: 403 })

  const body = await req.json()
  const parsed = savedSearchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid search", details: parsed.error.flatten() }, { status: 400 })
  }

  const search = await prisma.savedSearch.create({
    data: {
      collectorId: collector.id,
      query: parsed.data.query,
      filters: parsed.data.filters,
      notifyEmail: parsed.data.notifyEmail,
    },
  })

  return NextResponse.json({ search }, { status: 201 })
}

// GET — list saved searches
export async function GET() {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const collector = await prisma.collector.findUnique({ where: { userId: session.user.id } })
  if (!collector) return NextResponse.json({ searches: [] })

  const searches = await prisma.savedSearch.findMany({
    where: { collectorId: collector.id },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ searches })
}

// DELETE — remove a saved search
export async function DELETE(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })

  await prisma.savedSearch.deleteMany({
    where: { id, collector: { userId: session.user.id } },
  })

  return NextResponse.json({ success: true })
}
