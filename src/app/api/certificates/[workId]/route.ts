import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ workId: string }> }
) {
  const { workId } = await params

  const certificates = await prisma.provenanceCertificate.findMany({
    where: { workId },
    orderBy: { issuedAt: "desc" },
    include: {
      work: {
        select: {
          title: true,
          editionKind: true,
          maker: { select: { slug: true, tier: true } },
          materials: { select: { name: true, origin: true } },
          processNotes: { take: 1, select: { hours: true, technique: true } },
        },
      },
    },
  })

  if (certificates.length === 0) {
    return NextResponse.json({ error: "No certificates found" }, { status: 404 })
  }

  // Return JSON for now — PDF rendering route can be added later
  return NextResponse.json({
    certificates: certificates.map((cert) => ({
      id: cert.hash,
      editionNumber: cert.editionNumber,
      workTitle: cert.work.title,
      makerName: cert.work.maker.slug.replace(/-/g, " "),
      makerTier: cert.work.maker.tier,
      editionKind: cert.work.editionKind,
      materials: cert.work.materials,
      processHours: cert.work.processNotes[0]?.hours,
      technique: cert.work.processNotes[0]?.technique,
      issuedAt: cert.issuedAt,
      verificationHash: cert.hash,
    })),
  })
}
