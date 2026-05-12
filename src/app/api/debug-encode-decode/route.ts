import { NextResponse } from "next/server"
import { encode, decode } from "@auth/core/jwt"

export async function GET() {
  const secret = process.env.AUTH_SECRET || "UNSET"
  const salt = "authjs.session-token"
  const token = { sub: "roundtrip-test", email: "test@test.com", name: "Round Trip", role: "COLLECTOR", id: "roundtrip-test" }
  
  let encoded: string = ""
  let decoded: unknown = null
  let error: string | null = null
  
  try {
    encoded = await encode({ token, secret, salt, maxAge: 3600 })
    decoded = await decode({ token: encoded, secret, salt })
  } catch (e: any) {
    error = e.message
  }
  
  return NextResponse.json({
    secret_starts_with: secret.substring(0, 8),
    salt,
    encoded_length: encoded.length,
    encoded_start: encoded.substring(0, 30),
    encoded_end: encoded.slice(-30),
    decoded_success: decoded !== null,
    decoded_sub: (decoded as any)?.sub,
    error,
  })
}
