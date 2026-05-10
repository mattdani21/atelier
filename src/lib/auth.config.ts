import type { NextAuthConfig } from "next-auth"
import Resend from "next-auth/providers/resend"

const authConfig: NextAuthConfig = {
  providers: [
    Resend({
      from: "atelier@mg.yourdomain.com",
    }),
  ],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const isOnDashboard = nextUrl.pathname.startsWith("/dashboard")
      const isOnAdmin = nextUrl.pathname.startsWith("/admin")
      const isOnApply = nextUrl.pathname.startsWith("/apply")

      if (isOnDashboard) {
        if (!isLoggedIn) return false
        return true
      }

      if (isOnAdmin) {
        if (!isLoggedIn) return false
        const role = auth?.user?.role
        if (role !== "ADMIN" && role !== "CURATOR") {
          return Response.redirect(new URL("/", nextUrl))
        }
        return true
      }

      if (isOnApply) {
        if (!isLoggedIn) return false
        return true
      }

      return true
    },
  },
  trustHost: true,
}

export default authConfig
