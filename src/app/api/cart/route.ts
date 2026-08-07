import { NextResponse } from "next/server"
import { getSession, guestDenied } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

// GET — get current cart
export async function GET() {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const denied = guestDenied(session)
  if (denied) return denied

  const collector = await prisma.collector.findUnique({
    where: { userId: session.user.id },
    include: {
      cart: {
        include: {
          items: {
            include: {
              variant: {
                include: {
                  work: {
                    include: {
                      maker: { select: { slug: true } },
                      media: { orderBy: { position: "asc" }, take: 1 },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  })

  if (!collector?.cart) {
    return NextResponse.json({ cart: { items: [] } })
  }

  return NextResponse.json({ cart: collector.cart })
}

// POST — add item to cart
export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const denied = guestDenied(session)
  if (denied) return denied

  const body = await req.json()
  const { workVariantId, quantity = 1, forceSingleMaker } = body

  if (!workVariantId) {
    return NextResponse.json({ error: "workVariantId required" }, { status: 400 })
  }

  // Verify variant exists and is available
  const variant = await prisma.workVariant.findUnique({
    where: { id: workVariantId },
    include: { work: { select: { status: true, makerId: true } } },
  })

  if (!variant || variant.work.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Variant not available" }, { status: 404 })
  }

  // Get or create collector + cart
  let collector = await prisma.collector.findUnique({
    where: { userId: session.user.id },
  })

  if (!collector) {
    collector = await prisma.collector.create({
      data: { userId: session.user.id },
    })
  }

  let cart = await prisma.cart.findUnique({
    where: { collectorId: collector.id },
    include: {
      items: {
        include: {
          variant: { include: { work: { select: { makerId: true } } } },
        },
      },
    },
  })

  if (!cart) {
    cart = await prisma.cart.create({
      data: { collectorId: collector.id },
      include: { items: { include: { variant: { include: { work: { select: { makerId: true } } } } } } },
    })
  }

  // P0.1: Single-maker cart constraint — check for cross-maker contamination
  const cartMakerIds = new Set(
    cart.items.map((item) => item.variant.work.makerId)
  )

  if (cartMakerIds.size > 0 && !cartMakerIds.has(variant.work.makerId)) {
    // Different maker detected
    if (forceSingleMaker) {
      // Clear cart and start fresh with this maker's item
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } })
      cartMakerIds.clear()
    } else {
      // Ask the client to confirm by returning a conflict signal
      return NextResponse.json({
        conflict: "different_maker",
        currentMakerId: [...cartMakerIds][0],
        requestedMakerId: variant.work.makerId,
        message: "This piece is from a different maker — start a separate order?",
      }, { status: 409 })
    }
  }

  // Upsert cart item
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_workVariantId: { cartId: cart.id, workVariantId } },
  })

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + quantity },
    })
  } else {
    await prisma.cartItem.create({
      data: { cartId: cart.id, workVariantId, quantity },
    })
  }

  logger.info("Cart item added", { collectorId: collector.id, workVariantId, quantity })
  return NextResponse.json({ success: true })
}

// PATCH — update item quantity
export async function PATCH(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const denied = guestDenied(session)
  if (denied) return denied

  const body = await req.json()
  const { cartItemId, quantity } = body

  if (!cartItemId || quantity === undefined) {
    return NextResponse.json({ error: "cartItemId and quantity required" }, { status: 400 })
  }

  if (quantity < 1) {
    await prisma.cartItem.delete({ where: { id: cartItemId } })
    return NextResponse.json({ success: true, removed: true })
  }

  await prisma.cartItem.update({
    where: { id: cartItemId },
    data: { quantity },
  })

  return NextResponse.json({ success: true })
}

// DELETE — remove item from cart
export async function DELETE(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const denied = guestDenied(session)
  if (denied) return denied

  const { searchParams } = new URL(req.url)
  const cartItemId = searchParams.get("id")
  if (!cartItemId) return NextResponse.json({ error: "id required" }, { status: 400 })

  await prisma.cartItem.delete({ where: { id: cartItemId } })
  return NextResponse.json({ success: true })
}
