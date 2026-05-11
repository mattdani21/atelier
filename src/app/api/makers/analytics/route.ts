import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { getMakerAnalytics, rollupMakerAnalytics } from "@/lib/analytics"

export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })
  if (!maker) return NextResponse.json({ error: "Not a maker" }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const days = parseInt(searchParams.get("days") || "30")

  // Roll up today's stats first (lazy refresh)
  await rollupMakerAnalytics(maker.id)

  const analytics = await getMakerAnalytics(maker.id, Math.min(days, 90))

  return NextResponse.json(analytics)
}
