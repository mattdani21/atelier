import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { checkListingStandards } from "@/lib/listing-standards"

/**
 * GET /api/works/[slug]/publish-readiness
 *
 * Returns the listing standards checklist for a work in DRAFT status.
 * Used by the work editor UI to show the maker what's missing before they
 * can publish. Does not require the work to be PUBLISHED.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { slug } = await params
  const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })
  if (!maker) {
    return NextResponse.json({ error: "Not a maker" }, { status: 403 })
  }

  const work = await prisma.work.findFirst({
    where: { slug, makerId: maker.id },
  })

  if (!work) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const report = await checkListingStandards(work.id)

  return NextResponse.json({
    workId: work.id,
    slug: work.slug,
    status: work.status,
    ...report,
  })
}
