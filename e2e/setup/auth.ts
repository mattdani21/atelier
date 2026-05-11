/**
 * Auth helpers for E2E tests.
 *
 * Generates valid Auth.js v5 JWT session cookies so tests can authenticate
 * as any test user without going through the magic-link flow.
 *
 * How it works:
 * 1. Encode a JWT matching what NextAuth's jwt() callback would produce
 * 2. Encrypt it into the session cookie format that Auth.js v5 expects
 * 3. Set the cookie on the page context
 *
 * Required env: AUTH_SECRET (must match what the dev server is using)
 */
import * as jose from "jose"

const AUTH_SECRET = process.env.AUTH_SECRET || "change-me-to-a-random-secret"

// Auth.js v5 session cookie name in development (non-HTTPS localhost)
const COOKIE_NAME = "authjs.session-token"

export interface TestUser {
  id: string
  email: string
  name: string
  role: string
}

/**
 * Generate a raw JWT matching NextAuth's JWT callback shape.
 * The `jwt()` callback adds `role` and `id` to the token when user is present,
 * and the `session()` callback reads them back.
 */
async function generateJwt(user: TestUser): Promise<string> {
  const secret = new TextEncoder().encode(AUTH_SECRET)

  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    id: user.id,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour
  }

  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret)
}

/**
 * Encrypt the JWT into the Auth.js v5 session cookie format.
 * Auth.js v5 encrypts session cookies using AUTH_SECRET as the key.
 * We do the same here manually.
 */
async function encryptJwt(jwt: string): Promise<string> {
  const secret = new TextEncoder().encode(AUTH_SECRET)
  const encoder = new TextEncoder()

  // Auth.js v5 session cookie: { user: { name, email, role, id } }
  // We'll encrypt the full session payload that Auth.js expects
  const sessionPayload = encoder.encode(jwt)

  // JWE-style encryption matching Auth.js internals
  // Use jose's compact encrypt with A128GCM
  const encrypted = await new jose.CompactEncrypt(sessionPayload)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .encrypt(secret)

  return encrypted
}

/**
 * Generate the complete session cookie value for a test user.
 * This mimics what NextAuth v5 sets after a successful sign-in.
 */
export async function generateSessionCookie(user: TestUser): Promise<{
  name: string
  value: string
  domain: string
  path: string
}> {
  const jwt = await generateJwt(user)
  const encrypted = await encryptJwt(jwt)

  return {
    name: COOKIE_NAME,
    value: encrypted,
    domain: "localhost",
    path: "/",
  }
}

/**
 * Set the auth cookie for a test user on a Playwright page or context.
 */
export async function authenticateAs(
  contextOrPage: { addCookies: (cookies: Array<{ name: string; value: string; domain: string; path: string }>) => Promise<void> },
  user: TestUser,
) {
  const cookie = await generateSessionCookie(user)
  await contextOrPage.addCookies([cookie])
}

// You can also export pre-built cookie objects for use in page.request directly:
export async function getAuthCookieHeader(user: TestUser): Promise<string> {
  const cookie = await generateSessionCookie(user)
  return `${cookie.name}=${cookie.value}`
}
