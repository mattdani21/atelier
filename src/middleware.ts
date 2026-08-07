import NextAuth from "next-auth"
import authConfig from "@/lib/auth.config"

// Middleware-compatible auth: uses JWT, no database adapter needed
const { auth: middlewareAuth } = NextAuth(authConfig)

export default middlewareAuth((req) => {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth

  const isDashboard = nextUrl.pathname.startsWith("/dashboard")
  const isAdmin = nextUrl.pathname.startsWith("/admin")

  if ((isDashboard || isAdmin) && !isLoggedIn) {
    return Response.redirect(new URL("/sign-in", nextUrl))
  }

  if (isAdmin) {
    const role = req.auth?.user?.role
    if (role !== "ADMIN" && role !== "CURATOR") {
      return Response.redirect(new URL("/", nextUrl))
    }
  }

  return null
})

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/apply/:path*"],
}
