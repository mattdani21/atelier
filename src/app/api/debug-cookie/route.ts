import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function GET() {
  const cookieStore = await cookies()
  const allCookies = cookieStore.getAll()
  const sessionCookie = allCookies.find(c => c.name.includes("authjs"))
  
  return NextResponse.json({
    found: !!sessionCookie,
    name: sessionCookie?.name,
    valueLength: sessionCookie?.value.length,
    // First 20 and last 20 chars 
    valueStart: sessionCookie?.value.substring(0, 30),
    valueEnd: sessionCookie?.value.slice(-30),
    // Count dots (JWE has 4 dots separating 5 parts)
    dotCount: sessionCookie ? (sessionCookie.value.match(/\./g) || []).length : 0,
    // Check for any URL encoding
    hasPlus: sessionCookie?.value.includes("+"),
    hasEquals: sessionCookie?.value.includes("="),
    hasSlash: sessionCookie?.value.includes("/"),
  })
}
