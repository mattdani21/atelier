/**
 * Off-platform contact detection — P2.2
 *
 * Scans message bodies for attempts to move conversation off-platform.
 * Three-strike escalation:
 *   1st offense: warning banner, message still sent
 *   2nd offense: message blocked, explanation shown
 *   3rd offense: thread frozen, admin notified
 */
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

// ─── Detection patterns ──────────────────────────────────────

const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/
const PHONE_PATTERN = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{2,4}[-.\s]?\d{3,6}/
const WHATSAPP_PATTERN = /whatsapp[:\s]*\+?[\d\s-]{7,}/i
const INSTAGRAM_PATTERN = /(?:instagram|ig)[:\s]*@?[\w.]+|@[\w.]+\s*(?:on|via)\s*(?:instagram|ig)/i
const DM_PATTERN = /\b(?:dm|direct message|private message|pm)\s+(?:me|us)\b/i
const PLATFORM_CONTACT_PATTERN = /(?:find|reach|contact|message)\s+(?:me|us)\s+(?:on|at|via)\s+/i
const TELEGRAM_PATTERN = /(?:telegram|t\.me)[:\s]*@?[\w]+/i
const SIGNAL_PATTERN = /signal[:\s]*\+?[\d\s-]{7,}/i

interface ContactFlag {
  pattern: string
  match: string
}

export function scanForOffPlatformContact(body: string): ContactFlag[] {
  const flags: ContactFlag[] = []

  const checks: Array<[string, RegExp]> = [
    ["email", EMAIL_PATTERN],
    ["phone", PHONE_PATTERN],
    ["whatsapp", WHATSAPP_PATTERN],
    ["instagram", INSTAGRAM_PATTERN],
    ["dm_request", DM_PATTERN],
    ["platform_contact", PLATFORM_CONTACT_PATTERN],
    ["telegram", TELEGRAM_PATTERN],
    ["signal", SIGNAL_PATTERN],
  ]

  for (const [name, pattern] of checks) {
    const match = body.match(pattern)
    if (match) {
      flags.push({ pattern: name, match: match[0] })
    }
  }

  return flags
}

export interface ContactCheckResult {
  allowed: boolean
  offenseCount: number
  warning: string | null
  blockReason: string | null
  threadFrozen: boolean
}

/**
 * Check a message for off-platform contact and apply escalation rules.
 */
export async function checkOffPlatformContact(
  conversationId: string,
  body: string,
): Promise<ContactCheckResult> {
  const flags = scanForOffPlatformContact(body)

  if (flags.length === 0) {
    return { allowed: true, offenseCount: 0, warning: null, blockReason: null, threadFrozen: false }
  }

  // Increment offense count
  const conversation = await prisma.conversation.update({
    where: { id: conversationId },
    data: { offenseCount: { increment: 1 } },
  })

  const offenseCount = conversation.offenseCount

  if (offenseCount === 1) {
    // First offense: warning only
    return {
      allowed: true,
      offenseCount,
      warning: `Sharing contact information is not allowed on Atelier. Messages are monitored to keep transactions safe on-platform. Further attempts will block your message.`,
      blockReason: null,
      threadFrozen: false,
    }
  }

  if (offenseCount === 2) {
    // Second offense: block the message
    return {
      allowed: false,
      offenseCount,
      warning: null,
      blockReason: `Your message was blocked because it appears to share off-platform contact information. Please keep all communication on Atelier. One more attempt will freeze this conversation.`,
      threadFrozen: false,
    }
  }

  // Third+ offense: freeze the thread
  logger.warn("Conversation frozen — repeated off-platform contact", {
    conversationId,
    offenseCount,
    flags: flags.map((f) => f.pattern),
  })

  return {
    allowed: false,
    offenseCount,
    warning: null,
    blockReason: `This conversation has been frozen due to repeated attempts to move communication off-platform. An administrator will review this conversation.`,
    threadFrozen: true,
  }
}
