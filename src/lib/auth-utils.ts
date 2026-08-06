import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { NextResponse } from "next/server"

type Role = "GUEST" | "COLLECTOR" | "MAKER" | "CURATOR" | "ADMIN"

export async function requireRole(...roles: Role[]) {
  const session = await auth()
  if (!session?.user) redirect("/sign-in")
  if (roles.length > 0 && !roles.includes(session.user.role as Role)) {
    redirect("/")
  }
  return session
}

export async function getSession() {
  return await auth()
}

/**
 * API-route guard: rejects unauthenticated requests (401) and GUEST-role
 * requests (403). GUEST users exist only via the E2E backdoor or pre-invite
 * legacy rows — invited users always hold a real role, so this enforces the
 * invite-only gate on purchase and maker surfaces.
 */
export function guestDenied(
  session: { user?: { role?: string | null } | null } | null,
): NextResponse | null {
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (session.user.role === "GUEST") {
    return NextResponse.json(
      { error: "An invite is required to use Atelier." },
      { status: 403 },
    )
  }
  return null
}
