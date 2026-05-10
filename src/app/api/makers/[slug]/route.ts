import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const maker = await prisma.maker.findUnique({
    where: { slug },
    include: {
      verifications: { where: { verifiedAt: { not: null } } },
      works: {
        where: { status: "PUBLISHED" },
        include: {
          variants: { take: 1 },
          media: { orderBy: { position: "asc" }, take: 1 },
        },
        orderBy: { publishedAt: "desc" },
      },
    },
  })

  if (!maker || maker.status !== "LIVE") {
    return NextResponse.json({ error: "Maker not found" }, { status: 404 })
  }

  // Don't expose internal fields
  const { stripeAccountId, stripeOnboarded, ...safeMaker } = maker

  return NextResponse.json({ maker: safeMaker })
}
