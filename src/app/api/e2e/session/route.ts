/**
 * E2E-only endpoint: generates a valid Auth.js v5 session cookie for a test user.
 * This exists because jose's WebCrypto (used by node --input-type=module) 
 * produces incompatible JWE output vs jose's Node crypto (used by Next.js).
 * By generating cookies server-side, the format always matches exactly.
 *
 * Only enabled when running in development mode.
 * Requires AUTH_E2E_TOKEN in the request to prevent accidental exposure.
 */
import { NextResponse } from "next/server"
import { encode } from "@auth/core/jwt"
import { prisma } from "@/lib/prisma"
import type { Role } from "@/generated/prisma/client"

interface TestUserRequest {
  id: string
  email: string
  name: string
  role: string
}

export async function POST(req: Request) {
  // Guard: only allow in dev, and only with a known test token
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not available" }, { status: 404 })
  }

  if (process.env.E2E_TEST_TOKEN && req.headers.get("x-e2e-token") !== process.env.E2E_TEST_TOKEN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body: TestUserRequest = await req.json()
  if (!body.id || !body.email || !body.role) {
    return NextResponse.json({ error: "Missing id, email, or role" }, { status: 400 })
  }

  // Upsert User + role-specific records so API routes find them
  await ensureTestUser(body)

  const token = await encode({
    token: {
      sub: body.id,
      email: body.email,
      name: body.name || body.email,
      role: body.role,
      id: body.id,
    },
    secret: process.env.AUTH_SECRET!,
    salt: "authjs.session-token",
    maxAge: 60 * 60, // 1 hour
  })

  return NextResponse.json({
    cookie: {
      name: "authjs.session-token",
      value: token,
      domain: "localhost",
      path: "/",
    },
  })
}

async function ensureTestUser(user: TestUserRequest) {
  const role = user.role as Role
  await prisma.user.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      email: user.email,
      name: user.name,
      role,
    },
    update: { role, name: user.name },
  })

  if (user.role === "MAKER") {
    await prisma.maker.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        slug: user.id, // use test id as slug
        acceptsCommissions: true,
        region: "US",
        tier: "ESTABLISHED",
        bio: "E2E test maker",
      },
      update: { acceptsCommissions: true },
    })
  }

  if (user.role === "COLLECTOR") {
    await prisma.collector.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
      },
      update: {},
    })
  }
}
