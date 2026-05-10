import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"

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
