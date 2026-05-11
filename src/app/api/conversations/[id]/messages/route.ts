import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"
import { RateLimiters } from "@/lib/rate-limiter"
import { checkOffPlatformContact } from "@/lib/contact-guard"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
    },
  })

  if (!conversation) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ messages: conversation.messages })
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // ── P2.1: Rate limiting ────────────────────────────────────
  const rateCheck = await RateLimiters.messageSend(session.user.id)
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many messages", retryAfterSeconds: rateCheck.retryAfterSeconds },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
      }
    )
  }

  const { id } = await params
  const body = await req.json()
  const { body: messageBody } = body

  if (!messageBody) return NextResponse.json({ error: "body required" }, { status: 400 })

  const conversation = await prisma.conversation.findUnique({ where: { id } })
  if (!conversation) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // Only participants can send messages
  if (conversation.openedById !== session.user.id) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 })
  }

  // ── P2.2: Off-platform contact guard ───────────────────────
  const contactCheck = await checkOffPlatformContact(id, messageBody)

  if (contactCheck.threadFrozen) {
    return NextResponse.json(
      { error: contactCheck.blockReason, offenseCount: contactCheck.offenseCount },
      { status: 403 }
    )
  }

  if (!contactCheck.allowed) {
    return NextResponse.json(
      { error: contactCheck.blockReason, offenseCount: contactCheck.offenseCount },
      { status: 400 }
    )
  }

  const flagged = contactCheck.offenseCount > 0

  const message = await prisma.message.create({
    data: {
      conversationId: id,
      senderId: session.user.id,
      body: messageBody,
      flagged,
    },
  })

  // Update conversation timestamp
  await prisma.conversation.update({
    where: { id },
    data: { updatedAt: new Date() },
  })

  logger.info("Message sent", {
    conversationId: id,
    messageId: message.id,
    flagged,
    offenseCount: contactCheck.offenseCount,
  })

  return NextResponse.json(
    {
      message,
      warning: contactCheck.warning,
    },
    { status: 201 }
  )
}
