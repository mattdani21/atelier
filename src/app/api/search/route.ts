import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get("q") || ""
  const craft = searchParams.get("craft")
  const region = searchParams.get("region")
  const material = searchParams.get("material")
  const edition = searchParams.get("edition")
  const minPrice = searchParams.get("minPrice")
  const maxPrice = searchParams.get("maxPrice")
  const maxLeadTime = searchParams.get("maxLeadTime")
  const sort = searchParams.get("sort") || "newest"
  const page = parseInt(searchParams.get("page") || "1")
  const limit = Math.min(parseInt(searchParams.get("limit") || "24"), 48)
  const offset = (page - 1) * limit

  // Build where clause
  const where: any = {
    status: "PUBLISHED",
    maker: { status: "LIVE" },
  }

  // Text search (Postgres FTS-like via contains)
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ]
  }

  if (craft) {
    where.maker = { ...where.maker, craftCategory: craft }
  }

  if (region) {
    where.maker = { ...where.maker, region: { contains: region, mode: "insensitive" } }
  }

  if (material) {
    where.materials = { some: { name: { contains: material, mode: "insensitive" } } }
  }

  if (edition) {
    where.editionKind = edition
  }

  if (maxLeadTime) {
    where.leadTimeDays = { lte: parseInt(maxLeadTime) }
  }

  // Build having clause for price filtering
  const having: any = {}
  if (minPrice) having.price_gte = parseInt(minPrice) * 100
  if (maxPrice) having.price_lte = parseInt(maxPrice) * 100

  // Sort
  let orderBy: any = { publishedAt: "desc" }
  if (sort === "price_asc") orderBy = { variants: { _count: "asc" } }
  if (sort === "price_desc") orderBy = { variants: { _count: "desc" } }

  // Count
  const total = await prisma.work.count({ where })

  // Fetch works with price filter via variants
  const works = await prisma.work.findMany({
    where,
    include: {
      maker: { select: { id: true, slug: true, region: true, craftCategory: true, tier: true } },
      variants: {
        where: {
          ...(minPrice ? { priceMinor: { gte: parseInt(minPrice) * 100 } } : {}),
          ...(maxPrice ? { priceMinor: { lte: parseInt(maxPrice) * 100 } } : {}),
        },
        take: 1,
        orderBy: { priceMinor: "asc" },
      },
      media: { orderBy: { position: "asc" }, take: 1 },
    },
    orderBy,
    skip: offset,
    take: limit,
  })

  // Filter out works that ended up with no variants after price filter
  const filtered = works.filter(w => w.variants.length > 0)

  return NextResponse.json({
    works: filtered,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    facets: {
      craftCategories: await getCraftFacets(),
    },
  })
}

async function getCraftFacets() {
  const result = await prisma.maker.groupBy({
    by: ["craftCategory"],
    where: { status: "LIVE" },
    _count: true,
  })
  return result
    .filter(r => r.craftCategory)
    .map(r => ({ value: r.craftCategory, count: r._count }))
}
