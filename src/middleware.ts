import NextAuth from "next-auth"
import authConfig from "@/lib/auth.config"

// Middleware-compatible auth: uses JWT, no database adapter needed
const { auth: middlewareAuth } = NextAuth(authConfig)

const PURCHASE_SURFACES = ["/cart", "/orders", "/commissions"]
const MAKER_ROLES = ["MAKER", "CURATOR", "ADMIN"]
const STAFF_ROLES = ["ADMIN", "CURATOR"]

export default middlewareAuth((req) => {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth
  const role = req.auth?.user?.role as string | undefined

  const isDashboard = nextUrl.pathname.startsWith("/dashboard")
  const isAdmin = nextUrl.pathname.startsWith("/admin")
  const isPurchase = PURCHASE_SURFACES.some(
    (p) => nextUrl.pathname === p || nextUrl.pathname.startsWith(`${p}/`),
  )

  // Admin + maker surfaces: must be logged in
  if ((isDashboard || isAdmin) && !isLoggedIn) {
    return Response.redirect(new URL("/sign-in", nextUrl))
  }

  // Admin surface: staff only
  if (isAdmin && !STAFF_ROLES.includes(role ?? "")) {
    return Response.redirect(new URL("/", nextUrl))
  }

  // Maker dashboard: makers + staff only (collectors get the public site)
  if (isDashboard && !MAKER_ROLES.includes(role ?? "")) {
    return Response.redirect(new URL("/", nextUrl))
  }

  // Purchase surfaces: any invited user, but never a GUEST
  if (isPurchase && (!isLoggedIn || role === "GUEST")) {
    return Response.redirect(new URL("/sign-in", nextUrl))
  }

  return null
})

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/apply/:path*",
    "/cart/:path*",
    "/orders/:path*",
    "/commissions/:path*",
  ],
}
