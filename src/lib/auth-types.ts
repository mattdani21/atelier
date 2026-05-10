import type { DefaultSession } from "next-auth"

// Inlined from Prisma schema to avoid cascading type check issues
type Role = "GUEST" | "COLLECTOR" | "MAKER" | "CURATOR" | "ADMIN"

declare module "next-auth" {
  interface User {
    role?: Role
  }
  interface Session {
    user: {
      id: string
      role?: Role
    } & DefaultSession["user"]
  }
}
