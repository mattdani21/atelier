/**
 * M2 — Invite-only access flow
 *
 * Admin issues codes → invitees redeem them → magic-link sign-in only serves
 * invited emails. Covers: issuance (admin-only), redemption happy path,
 * rejection paths (invalid/expired/exhausted), GUEST role gate on purchase
 * surfaces, role upgrades, and the sign-in page UX.
 *
 * DB assertions run through e2e/setup/db.ts (tsx) because the generated
 * Prisma client is ESM-only and Playwright loads specs as CJS.
 */
import { test, expect, type Page } from "@playwright/test"
import { execFileSync } from "node:child_process"
import { authenticateAs, getAuthCookieHeader, type TestUser } from "./setup/auth"

const BASE = "http://localhost:3000"

const ADMIN: TestUser = {
  id: "e2e_admin", email: "admin@atelier.test", name: "E2E Admin", role: "ADMIN",
}
const MAKER: TestUser = {
  id: "e2e_maker", email: "maker@atelier.test", name: "E2E Maker", role: "MAKER",
}
const GUEST: TestUser = {
  id: "e2e_guest", email: "guest@atelier.test", name: "E2E Guest", role: "GUEST",
}

const stamp = Date.now().toString(36).toUpperCase()
// Insert the stamp before the domain so the address stays valid:
// "user@atelier.test" → "user_MSHYELCP@atelier.test"
const uniq = (p: string) => p.replace("@", `_${stamp}@`)

function db(fn: string, ...args: string[]): Record<string, unknown> {
  const out = execFileSync(
    "npx",
    ["tsx", "e2e/setup/db.ts", fn, ...args],
    { cwd: process.cwd(), env: process.env as NodeJS.ProcessEnv, encoding: "utf-8" },
  )
  return JSON.parse(out.trim().split("\n").pop()!)
}

async function issueInvite(page: Page, overrides: Record<string, unknown> = {}) {
  const res = await page.request.post(`${BASE}/api/admin/invites`, {
    headers: {
      Cookie: await getAuthCookieHeader(ADMIN),
      "Content-Type": "application/json",
    },
    data: { role: "COLLECTOR", maxUses: 1, ...overrides },
  })
  expect(res.status()).toBe(201)
  const body = await res.json()
  return body.invites[0]
}

test.describe("Invite-only access (M2)", () => {
  test("1. Admin issues invite codes", async ({ page }) => {
    const invite = await issueInvite(page, { role: "COLLECTOR", maxUses: 1 })

    expect(invite.code).toMatch(/^ATELIER-[A-HJ-NP-Z2-9]{8}$/)
    expect(invite.role).toBe("COLLECTOR")
    expect(invite.maxUses).toBe(1)
    expect(invite.usedCount).toBe(0)
  })

  test("2. Non-admins cannot issue invites", async ({ page }) => {
    for (const user of [GUEST, MAKER]) {
      const res = await page.request.post(`${BASE}/api/admin/invites`, {
        headers: {
          Cookie: await getAuthCookieHeader(user),
          "Content-Type": "application/json",
        },
        data: { role: "COLLECTOR" },
      })
      expect(res.status()).toBe(403)
    }
  })

  test("3. Redemption creates the user with the invited role", async ({ page }) => {
    const invite = await issueInvite(page, { role: "COLLECTOR", maxUses: 1 })
    const email = uniq("newcollector@atelier.test")

    const res = await page.request.post(`${BASE}/api/invites/redeem`, {
      headers: { "Content-Type": "application/json" },
      data: { code: invite.code, email },
    })
    expect(res.status()).toBe(200)
    expect(await res.json()).toEqual({ ok: true, role: "COLLECTOR" })

    // User row exists with the invited role (redeem normalizes email to lowercase)
    expect(db("getUserRole", email.toLowerCase()).role).toBe("COLLECTOR")

    // Redemption recorded, usage counted
    expect(db("getRedemption", invite.id).email).toBe(email.toLowerCase())
    expect(db("getInvite", invite.id).usedCount).toBe(1)
  })

  test("4. Rejected: invalid, expired, and exhausted codes", async ({ page }) => {
    // Invalid code
    let res = await page.request.post(`${BASE}/api/invites/redeem`, {
      headers: { "Content-Type": "application/json" },
      data: { code: "ATELIER-BOGUS12", email: uniq("nobody@atelier.test") },
    })
    expect(res.status()).toBe(403)

    // Expired code
    const expired = await issueInvite(page)
    db("expireInvite", expired.id)
    res = await page.request.post(`${BASE}/api/invites/redeem`, {
      headers: { "Content-Type": "application/json" },
      data: { code: expired.code, email: uniq("expired@atelier.test") },
    })
    expect(res.status()).toBe(403)

    // Exhausted code (maxUses = 1, two different emails)
    const oneUse = await issueInvite(page, { maxUses: 1 })
    res = await page.request.post(`${BASE}/api/invites/redeem`, {
      headers: { "Content-Type": "application/json" },
      data: { code: oneUse.code, email: uniq("first@atelier.test") },
    })
    expect(res.status()).toBe(200)
    res = await page.request.post(`${BASE}/api/invites/redeem`, {
      headers: { "Content-Type": "application/json" },
      data: { code: oneUse.code, email: uniq("second@atelier.test") },
    })
    expect(res.status()).toBe(403)
  })

  test("5. GUEST cannot use purchase surfaces", async ({ page }) => {
    await authenticateAs(page.context(), GUEST)

    const res = await page.request.post(`${BASE}/api/cart`, {
      headers: {
        Cookie: await getAuthCookieHeader(GUEST),
        "Content-Type": "application/json",
      },
      data: { workVariantId: "does-not-matter", quantity: 1 },
    })
    expect(res.status()).toBe(403)
  })

  test("6. Redeeming a MAKER invite upgrades an existing GUEST", async ({ page }) => {
    // Ensure the GUEST user row exists
    await authenticateAs(page.context(), GUEST)

    const invite = await issueInvite(page, { role: "MAKER", maxUses: 1 })
    const res = await page.request.post(`${BASE}/api/invites/redeem`, {
      headers: { "Content-Type": "application/json" },
      data: { code: invite.code, email: GUEST.email },
    })
    expect(res.status()).toBe(200)
    expect((await res.json()).role).toBe("MAKER")

    expect(db("getUserRole", GUEST.email).role).toBe("MAKER")
  })

  test("7. Sign-in page: bad code rejected, good code accepted", async ({ page }) => {
    await page.goto("/sign-in")

    // Bad code → clear rejection before any email is sent
    await page.fill('input[type="email"]', uniq("badcode@atelier.test"))
    await page.fill('input[type="text"]', "ATELIER-BOGUS12")
    await page.click('button[type="submit"]')
    await expect(page.locator("text=This invite code is not valid.")).toBeVisible()

    // Good code → invite accepted, magic link requested
    const invite = await issueInvite(page, { maxUses: 5 })
    await page.fill('input[type="email"]', uniq("goodcode@atelier.test"))
    await page.fill('input[type="text"]', invite.code)
    await page.click('button[type="submit"]')
    await expect(page.locator("text=Invite accepted.")).toBeVisible()
  })
})
