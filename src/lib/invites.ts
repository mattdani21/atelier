/**
 * Invite-only access flow (M2).
 *
 * Admins issue InviteCodes; a user redeems one with their email. Redemption
 * upgrades the user's role (never downgrades, never demotes ADMIN) and is
 * atomic against concurrent redemptions via an updateMany guard on maxUses.
 */
import { randomInt } from "node:crypto"
import type { Role } from "@/generated/prisma/client"
import type { PrismaClient } from "@/generated/prisma/client"

// Unambiguous alphabet: no 0/O/1/I/L
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
const CODE_LENGTH = 8

export type RedeemResult =
  | { ok: true; role: Role; createdUser: boolean }
  | { ok: false; error: "invalid" | "expired" | "max_uses"; status: number }

export function generateInviteCode(): string {
  const chars: string[] = []
  for (let i = 0; i < CODE_LENGTH; i++) {
    chars.push(CODE_ALPHABET[randomInt(CODE_ALPHABET.length)])
  }
  return `ATELIER-${chars.join("")}`
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "")
}

/**
 * Redeem an invite code for an email address. Creates the user row if it does
 * not exist yet (magic-link sign-in will then find an invited user), upgrades
 * the role otherwise.
 */
export async function redeemInvite(
  prisma: PrismaClient,
  input: { code: string; email: string },
): Promise<RedeemResult> {
  const email = input.email.trim().toLowerCase()
  const code = normalizeCode(input.code)

  const invite = await prisma.inviteCode.findUnique({ where: { code } })
  if (!invite) return { ok: false, error: "invalid", status: 403 }
  if (invite.expiresAt && invite.expiresAt < new Date()) {
    return { ok: false, error: "expired", status: 403 }
  }

  // Atomic maxUses guard: only one concurrent redemption wins when full.
  const claimed = await prisma.inviteCode.updateMany({
    where: { id: invite.id, usedCount: { lt: invite.maxUses } },
    data: { usedCount: { increment: 1 } },
  })
  if (claimed.count === 0) return { ok: false, error: "max_uses", status: 403 }

  try {
    const existing = await prisma.user.findUnique({ where: { email } })
    const createdUser = !existing

    const user = await prisma.user.upsert({
      where: { email },
      create: { email, name: null, role: invite.role },
      update: { role: upgradeRole(existing?.role ?? "GUEST", invite.role) },
    })

    await prisma.inviteRedemption.create({
      data: { inviteId: invite.id, userId: user.id, email },
    })

    return { ok: true, role: user.role, createdUser }
  } catch (err) {
    // Roll back the claim so a failed redemption doesn't burn a use.
    await prisma.inviteCode.update({
      where: { id: invite.id },
      data: { usedCount: { decrement: 1 } },
    })
    throw err
  }
}

/**
 * Invites only ever upgrade a role, never downgrade it. ADMIN is absolute —
 * nothing can strip it.
 */
export function upgradeRole(current: Role, invited: Role): Role {
  if (current === "ADMIN") return "ADMIN"
  if (invited === "ADMIN") return "ADMIN"
  const rank: Record<Role, number> = {
    GUEST: 0,
    COLLECTOR: 1,
    MAKER: 2,
    CURATOR: 3,
    ADMIN: 4,
  }
  return rank[invited] > rank[current] ? invited : current
}
