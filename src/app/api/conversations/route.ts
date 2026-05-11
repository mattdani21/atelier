import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"
import { RateLimiters } from "@/lib/rate-limiter"

// POST — open a new conversation (scoped to a work or commission)
export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // ── P2.1: Rate limiting — 5 conversations per hour ─────────
  const rateCheck = await RateLimiters.conversationCreate(session.user.id)
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many conversations", retryAfterSeconds: rateCheck.retryAfterSeconds },
      { status: 429, headers: { "Retry-After": String(rateCheck.retryAfterSeconds) } }
    )
  }

  const body = await req.json()
  const { scopeKind, scopeId, message } = body

  if (!scopeKind || !scopeId || !["WORK", "COMMISSION"].includes(scopeKind)) {
    return NextResponse.json({ error: "scopeKind and scopeId required" }, { status: 400 })
  }

  // Verify the user is involved with this scope
  if (scopeKind === "COMMISSION") {
    const commission = await prisma.commission.findUnique({ where: { id: scopeId } })
    if (!commission) return NextResponse.json({ error: "Commission not found" }, { status: 404 })

    const collector = await prisma.collector.findUnique({ where: { userId: session.user.id } })
    const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })

    if (commission.collectorId !== collector?.id && commission.makerId !== maker?.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 })
    }
  }

  if (scopeKind === "WORK") {
    const work = await prisma.work.findUnique({ where: { id: scopeId } })
    if (!work) return NextResponse.json({ error: "Work not found" }, { status: 404 })

    // Must be the maker or have purchased it
    const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })
    if (maker?.id === work.makerId) {
      // OK — maker
    } else {
      const collector = await prisma.collector.findUnique({ where: { userId: session.user.id } })
      const hasPurchased = collector && await prisma.orderItem.findFirst({
        where: {
          order: { collectorId: collector.id },
          variant: { workId: scopeId },
        },
      })
      if (!hasPurchased) {
        return NextResponse.json({ error: "Not authorized" }, { status: 403 })
      }
    }
  }

  const conversation = await prisma.conversation.create({
    data: {
      scopeKind,
      scopeId,
      openedById: session.user.id,
      messages: message ? {
        create: { senderId: session.user.id, body: message },
      } : undefined,
    },
    include: { messages: true },
  })

  logger.info("Conversation opened", { conversationId: conversation.id, scopeKind, scopeId })
  return NextResponse.json({ conversation }, { status: 201 })
}

// GET — list conversations for the current user
export async function GET(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const scopeKind = searchParams.get("scopeKind")
  const scopeId = searchParams.get("scopeId")

  const where: any = {}
  if (scopeKind) where.scopeKind = scopeKind
  if (scopeId) where.scopeId = scopeId

  const conversations = await prisma.conversation.findMany({
    where,
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { updatedAt: "desc" },
  })

  // Filter to only conversations the user is involved in
  const userId = session.user.id
  const filtered = conversations.filter((c) => {
    // For simplicity, if the user opened it, they can see it
    return c.openedById === userId
  })

  return NextResponse.json({ conversations: filtered })
}
