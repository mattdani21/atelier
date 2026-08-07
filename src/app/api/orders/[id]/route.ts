import { NextResponse } from "next/server"
import { getSession, guestDenied } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"
import { evaluateMakerTier } from "@/lib/tiers"
import { generateProvenanceCertificate } from "@/lib/provenance"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const denied = guestDenied(session)
  if (denied) return denied

  const { id } = await params

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          variant: {
            include: {
              work: {
                include: {
                  media: { orderBy: { position: "asc" }, take: 1 },
                  maker: { select: { slug: true, region: true } },
                },
              },
            },
          },
          maker: { select: { slug: true } },
        },
      },
    },
  })

  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 })

  return NextResponse.json({ order })
}

// Maker: update order item progress
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const denied = guestDenied(session)
  if (denied) return denied

  const { id } = await params
  const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })
  if (!maker) return NextResponse.json({ error: "Not a maker" }, { status: 403 })

  const body = await req.json()
  const { orderItemId, status, progressPhotoUrl, trackingNumber, carrier } = body

  if (orderItemId) {
    const item = await prisma.orderItem.findUnique({
      where: { id: orderItemId },
      include: { order: true },
    })

    if (!item || item.makerId !== maker.id) {
      return NextResponse.json({ error: "Not your order item" }, { status: 403 })
    }

    // OrderItem has no `status` field — status lives on Order
    // Progress photo tracking
    if (progressPhotoUrl) {
      await prisma.orderItem.update({
        where: { id: orderItemId },
        data: {
          progressPhotos: [...(item.progressPhotos || []), progressPhotoUrl],
        },
      })
    }

    // If maker sets status to IN_PROGRESS, update the order
    if (status === "IN_PROGRESS") {
      await prisma.order.update({
        where: { id: item.orderId },
        data: { status: "IN_PROGRESS" },
      })
    }

    // If shipping, create or update shipment
    if (trackingNumber) {
      await prisma.shipment.upsert({
        where: { id: `${item.orderId}-${item.makerId}` },
        create: {
          orderId: item.orderId,
          makerId: item.makerId,
          carrier: carrier || "other",
          tracking: trackingNumber,
          status: "shipped",
        },
        update: {
          carrier: carrier || "other",
          tracking: trackingNumber,
          status: "shipped",
        },
      })

      // Update order status if all items shipped
      const unshippedItems = await prisma.orderItem.count({
        where: { orderId: item.orderId, NOT: { id: orderItemId } },
      })

      if (unshippedItems === 0) {
        await prisma.order.update({
          where: { id: item.orderId },
          data: { status: "SHIPPED" },
        })
      }
    }

    logger.info("Order item updated by maker", { orderItemId, makerId: maker.id, status })

    // Generate provenance certificate when item is marked shipped
    if (status === "SHIPPED" || trackingNumber) {
      generateProvenanceCertificate(orderItemId)
        .then(async (cert) => {
          if (!cert) return

          // Upload PDF to storage
          const { uploadBuffer } = await import("@/lib/storage")
          const pdfUrl = await uploadBuffer(
            "certificate",
            cert.buffer,
            `cert-${cert.hash}.pdf`,
            "application/pdf"
          )

          // Update certificate with PDF URL
          const certRecord = await prisma.provenanceCertificate.findFirst({
            where: { hash: cert.hash },
          })
          if (certRecord) {
            await prisma.provenanceCertificate.update({
              where: { id: certRecord.id },
              data: { pdfUrl },
            })
          }

          // Email the collector
          const order = await prisma.order.findUnique({
            where: { id: item.orderId },
            include: {
              collector: { include: { user: { select: { email: true } } } },
            },
          })

          if (order?.collector?.user?.email) {
            const { sendEmail } = await import("@/lib/email")
            const { CertificateEmail } = await import("@/emails/certificate")
            const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"

            sendEmail({
              to: order.collector.user.email,
              subject: `Your Certificate of Provenance — ${cert.workTitle}`,
              react: CertificateEmail({
                workTitle: cert.workTitle,
                makerName: cert.makerName,
                editionNumber: cert.editionNumber,
                verifyUrl: `${appUrl}/verify/${cert.hash}`,
                pdfUrl,
              }),
            }).catch(() => {})

            logger.info("Certificate email queued", {
              orderId: item.orderId,
              certificationHash: cert.hash,
              collectorEmail: order.collector.user.email,
            })
          }
        })
        .catch((err) => {
          logger.error("Certificate generation failed", { orderItemId, error: String(err) })
        })
    }

    // Evaluate tier after shipping
    evaluateMakerTier(maker.id).catch(() => {})
  }

  return NextResponse.json({ success: true })
}
