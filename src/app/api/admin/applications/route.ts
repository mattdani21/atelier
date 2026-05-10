import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

export async function GET(req: Request) {
  const session = await getSession()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const status = searchParams.get("status") || "SUBMITTED"

  const applications = await prisma.makerApplication.findMany({
    where: { status: status as any },
    include: {
      maker: { select: { id: true, slug: true, createdAt: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ applications })
}
