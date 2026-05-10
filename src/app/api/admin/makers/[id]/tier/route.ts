import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { setMakerTier } from "@/lib/tiers"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const { tier } = body

  if (!["ADMITTED", "ESTABLISHED", "MASTER"].includes(tier)) {
    return NextResponse.json({ error: "Invalid tier" }, { status: 400 })
  }

  try {
    await setMakerTier(id, tier, session.user.id)
    return NextResponse.json({ success: true, tier })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
