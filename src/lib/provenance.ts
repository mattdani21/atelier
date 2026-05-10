import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

/**
 * Generate a provenance certificate for a completed work.
 * In production, this would use a PDF library (pdf-lib, Puppeteer, etc.)
 * to create a styled PDF. For now, generates a JSON document that
 * serves as the certificate data — PDF rendering happens via a server
 * route with a proper template.
 *
 * Spec §5.4: "each work ships with a signed PDF (generated server-side)
 * with edition number, materials, completion date, maker's mark."
 */

interface CertificateData {
  certificateId: string
  workTitle: string
  makerName: string
  makerTier: string
  editionKind: string
  editionNumber: number
  materials: { name: string; origin?: string }[]
  processHours?: number
  technique?: string
  completedAt: string
  issuedAt: string
  verificationHash: string
}

export async function generateProvenanceCertificate(
  orderItemId: string
): Promise<CertificateData | null> {
  const orderItem = await prisma.orderItem.findUnique({
    where: { id: orderItemId },
    include: {
      variant: {
        include: {
          work: {
            include: {
              maker: { select: { slug: true, tier: true } },
              materials: true,
              processNotes: { take: 1 },
            },
          },
        },
      },
    },
  })

  if (!orderItem?.variant?.work) return null

  const work = orderItem.variant.work
  const processNote = work.processNotes[0]

  // Generate edition number — count of completed orders for this work
  const editionCount = await prisma.provenanceCertificate.count({
    where: { workId: work.id },
  })

  const editionNumber = editionCount + 1

  // Create a simple hash for verification
  const { createHash } = await import("crypto")
  const hashInput = `${work.id}-${editionNumber}-${Date.now()}`
  const hash = createHash("sha256").update(hashInput).digest("hex").slice(0, 16)

  const certificateData: CertificateData = {
    certificateId: hash,
    workTitle: work.title,
    makerName: work.maker.slug.replace(/-/g, " "),
    makerTier: work.maker.tier,
    editionKind: work.editionKind,
    editionNumber,
    materials: work.materials.map((m) => ({
      name: m.name,
      origin: m.origin || undefined,
    })),
    processHours: processNote?.hours || undefined,
    technique: processNote?.technique || undefined,
    completedAt: new Date().toISOString(),
    issuedAt: new Date().toISOString(),
    verificationHash: hash,
  }

  // Store in database
  await prisma.provenanceCertificate.create({
    data: {
      workId: work.id,
      editionNumber,
      hash,
      issuedAt: new Date(),
    },
  })

  logger.info("Provenance certificate generated", {
    workId: work.id,
    editionNumber,
    hash,
  })

  return certificateData
}
