import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { redeemInvite } from "@/lib/invites"
import { redeemInviteSchema } from "@/lib/validators/invite"
import { logger } from "@/lib/logger"

// POST /api/invites/redeem — public: redeem an invite code for an email.
// Creates the user (with the invited role) if they don't exist yet, so the
// magic-link sign-in flow only ever serves invited emails.
export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = redeemInviteSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 422 },
    )
  }

  const result = await redeemInvite(prisma, parsed.data)
  if (!result.ok) {
    const message =
      result.error === "expired"
        ? "This invite code has expired."
        : result.error === "max_uses"
          ? "This invite code has already been fully used."
          : "This invite code is not valid."
    return NextResponse.json({ error: message }, { status: result.status })
  }

  logger.info("Invite redeemed", { email: parsed.data.email, role: result.role })
  return NextResponse.json({ ok: true, role: result.role })
}
