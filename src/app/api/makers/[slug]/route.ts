import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { slug } = await params

  const maker = await prisma.maker.findFirst({
    where: { slug },
    select: {
      id: true,
      slug: true,
      acceptsCommissions: true,
      region: true,
      tier: true,
      user: { select: { name: true, email: true } },
    },
  })

  if (!maker) return NextResponse.json({ error: "Maker not found" }, { status: 404 })

  return NextResponse.json({ maker })
}
