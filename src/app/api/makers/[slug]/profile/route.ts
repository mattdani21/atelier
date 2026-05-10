import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { updateMakerProfileSchema } from "@/lib/validators/maker"
import { logger } from "@/lib/logger"

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { slug } = await params
  const maker = await prisma.maker.findUnique({ where: { slug, userId: session.user.id } })
  if (!maker) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const body = await req.json()
  const parsed = updateMakerProfileSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  const updated = await prisma.maker.update({
    where: { id: maker.id },
    data: parsed.data,
  })

  logger.info("Maker profile updated", { makerId: maker.id })
  return NextResponse.json({ maker: updated })
}
