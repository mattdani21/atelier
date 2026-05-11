/**
 * Provenance certificate PDF generator.
 *
 * Generates a styled A4 PDF certificate with work metadata, materials,
 * maker information, and a QR code linking to the verification page.
 * Uses pdf-lib (no headless browser required).
 *
 * Spec §5.4 + P1.2: "each work ships with a signed PDF with edition number,
 * materials, completion date, maker's mark, and a QR code"
 */
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"
import { PDFDocument, rgb, StandardFonts, PDFPage, type RGB } from "pdf-lib"
import QRCode from "qrcode"

// ─── Brand colours ───────────────────────────────────────────
const OFF_WHITE: RGB = rgb(0.98, 0.98, 0.97)
const BRASS: RGB = rgb(0.773, 0.647, 0.447)
const CHARCOAL: RGB = rgb(0.15, 0.15, 0.15)
const MUTED: RGB = rgb(0.4, 0.4, 0.4)

// A4 in points
const PAGE_W = 595.28
const PAGE_H = 841.89
const MARGIN = 60

export interface CertificatePDF {
  buffer: Buffer
  hash: string
  workTitle: string
  makerName: string
  editionNumber: number
}

/**
 * Generate a provenance certificate PDF for a shipped order item.
 * Returns the PDF buffer and metadata; the caller is responsible for
 * storing the PDF and updating the database.
 */
export async function generateProvenanceCertificate(
  orderItemId: string
): Promise<CertificatePDF | null> {
  // ── Fetch data ─────────────────────────────────────────────
  const orderItem = await prisma.orderItem.findUnique({
    where: { id: orderItemId },
    include: {
      variant: {
        include: {
          work: {
            include: {
              maker: {
                select: {
                  slug: true,
                  tier: true,
                  region: true,
                  craftCategory: true,
                  portraitUrl: true,
                },
              },
              materials: true,
              processNotes: { take: 1 },
              media: { where: { kind: "PHOTO" }, orderBy: { position: "asc" }, take: 1 },
            },
          },
        },
      },
    },
  })

  if (!orderItem?.variant?.work) return null

  const work = orderItem.variant.work
  const maker = work.maker
  const processNote = work.processNotes[0]

  // Generate edition number + hash
  const editionCount = await prisma.provenanceCertificate.count({
    where: { workId: work.id },
  })
  const editionNumber = editionCount + 1

  const { createHash } = await import("crypto")
  const hashInput = `${work.id}-${editionNumber}-${Date.now()}`
  const hash = createHash("sha256").update(hashInput).digest("hex").slice(0, 16)

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  const verifyUrl = `${appUrl}/verify/${hash}`

  // ── Generate QR code ───────────────────────────────────────
  const qrPng = await QRCode.toBuffer(verifyUrl, {
    width: 240,
    margin: 2,
    color: { dark: "#262626", light: "#FAFAF7" },
  })

  // ── Build PDF ──────────────────────────────────────────────
  const doc = await PDFDocument.create()
  const page = doc.addPage([PAGE_W, PAGE_H])

  // Embed fonts
  const titleFont = await doc.embedFont(StandardFonts.TimesRomanBold)
  const bodyFont = await doc.embedFont(StandardFonts.TimesRoman)
  const sansFont = await doc.embedFont(StandardFonts.Helvetica)
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold)

  // Embed QR code image
  const qrImage = await doc.embedPng(qrPng)

  // Background
  page.drawRectangle({
    x: 0, y: 0, width: PAGE_W, height: PAGE_H,
    color: OFF_WHITE,
  })

  // ── Header ─────────────────────────────────────────────────
  // ATELIER wordmark (top left)
  page.drawText("ATELIER", {
    x: MARGIN, y: PAGE_H - MARGIN - 20,
    size: 14,
    font: sansBold,
    color: CHARCOAL,
  })
  page.drawText("Craftsmanship Verified", {
    x: MARGIN, y: PAGE_H - MARGIN - 38,
    size: 9,
    font: sansFont,
    color: MUTED,
  })

  // Top brass rule
  page.drawLine({
    start: { x: MARGIN, y: PAGE_H - MARGIN - 60 },
    end: { x: PAGE_W - MARGIN, y: PAGE_H - MARGIN - 60 },
    thickness: 1,
    color: BRASS,
  })

  // ── Title ──────────────────────────────────────────────────
  page.drawText("CERTIFICATE OF PROVENANCE", {
    x: MARGIN, y: PAGE_H - MARGIN - 110,
    size: 22,
    font: titleFont,
    color: CHARCOAL,
  })

  // Work title + maker
  page.drawText(`For ${work.title}`, {
    x: MARGIN, y: PAGE_H - MARGIN - 140,
    size: 16,
    font: titleFont,
    color: BRASS,
  })
  page.drawText(`by ${maker.slug.replace(/-/g, " ")}`, {
    x: MARGIN, y: PAGE_H - MARGIN - 162,
    size: 13,
    font: bodyFont,
    color: CHARCOAL,
  })

  // ── Left column: metadata ──────────────────────────────────
  const leftX = MARGIN
  let y = PAGE_H - MARGIN - 210

  const addMetaRow = (label: string, value: string) => {
    page.drawText(label, { x: leftX, y, size: 9, font: sansBold, color: MUTED })
    page.drawText(value, { x: leftX, y: y - 15, size: 11, font: bodyFont, color: CHARCOAL })
    y -= 42
  }

  addMetaRow("EDITION", `${editionNumber}  ·  ${work.editionKind.replace(/_/g, " ")}`)
  addMetaRow("COMPLETED", new Date().toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" }))
  addMetaRow("LEAD TIME", `${work.leadTimeDays} days`)

  // Materials
  page.drawText("MATERIALS", { x: leftX, y, size: 9, font: sansBold, color: MUTED })
  y -= 18
  for (const m of work.materials) {
    const origin = m.origin ? ` (${m.origin})` : ""
    page.drawText(`• ${m.name}${origin}`, { x: leftX + 4, y, size: 10, font: bodyFont, color: CHARCOAL })
    y -= 16
  }
  y -= 10

  if (processNote?.technique) {
    addMetaRow("TECHNIQUE", processNote.technique)
  }
  if (processNote?.hours) {
    addMetaRow("HOURS", `${processNote.hours} hours`)
  }

  // Maker info
  addMetaRow("MAKER TIER", maker.tier)
  if (maker.craftCategory) {
    addMetaRow("CRAFT", maker.craftCategory)
  }
  if (maker.region) {
    addMetaRow("REGION", maker.region)
  }

  // ── Right column: QR code ──────────────────────────────────
  const qrX = PAGE_W - MARGIN - 120
  const qrY = PAGE_H - MARGIN - 240
  const qrSize = 120

  page.drawImage(qrImage, {
    x: qrX, y: qrY,
    width: qrSize, height: qrSize,
  })

  page.drawText("Verify this certificate", {
    x: qrX, y: qrY - 18,
    size: 8,
    font: sansFont,
    color: MUTED,
  })
  page.drawText(verifyUrl, {
    x: qrX, y: qrY - 32,
    size: 7,
    font: sansFont,
    color: BRASS,
  })

  // ── Bottom brass rule ──────────────────────────────────────
  page.drawLine({
    start: { x: MARGIN, y: MARGIN + 60 },
    end: { x: PAGE_W - MARGIN, y: MARGIN + 60 },
    thickness: 1,
    color: BRASS,
  })

  // Bottom metadata
  page.drawText(`Hash: ${hash}`, {
    x: MARGIN, y: MARGIN + 38,
    size: 8, font: sansFont, color: MUTED,
  })
  page.drawText(`Issued: ${new Date().toISOString().split("T")[0]}`, {
    x: MARGIN, y: MARGIN + 24,
    size: 8, font: sansFont, color: MUTED,
  })

  // ── Serialize ──────────────────────────────────────────────
  const pdfBytes = await doc.save()
  const buffer = Buffer.from(pdfBytes)

  // Store certificate record in DB
  await prisma.provenanceCertificate.create({
    data: {
      workId: work.id,
      editionNumber,
      hash,
      issuedAt: new Date(),
      pdfUrl: null, // Will be set by caller after upload
    },
  })

  logger.info("Provenance certificate PDF generated", {
    workId: work.id,
    editionNumber,
    hash,
    pdfSize: buffer.length,
  })

  return {
    buffer,
    hash,
    workTitle: work.title,
    makerName: maker.slug.replace(/-/g, " "),
    editionNumber,
  }
}
