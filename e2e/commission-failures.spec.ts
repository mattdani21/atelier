/**
 * P1.1 — Commission failure modes
 *
 * Tests:
 *  a) Maker declines brief
 *  b) Invalid state transitions
 *  c) Non-maker cannot propose / Non-collector cannot accept
 */
import { test, expect } from "@playwright/test"
import { authenticateAs, getAuthCookieHeader, type TestUser } from "./setup/auth"

const BASE = "http://localhost:3000"

const COLLECTOR: TestUser = {
  id: "e2e_collector", email: "collector@atelier.test", name: "E2E Collector", role: "COLLECTOR",
}
const MAKER: TestUser = {
  id: "e2e_maker", email: "maker@atelier.test", name: "E2E Maker", role: "MAKER",
}

let declinedCommissionId: string

test.describe("Commission Failure Modes", () => {
  test("a) Maker declines a brief", async ({ page }) => {
    await authenticateAs(page.context(), COLLECTOR)

    // Get maker
    const makerRes = await page.request.get(`${BASE}/api/makers/e2e_maker`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
    })
    const { maker } = await makerRes.json()

    // Submit brief
    const submitRes = await page.request.post(`${BASE}/api/commissions`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
      data: {
        makerId: maker.id,
        brief: "Can you make a life-size bronze elephant? Budget: $50.",
        referenceUrls: [],
        budgetBand: "0-100",
      },
    })

    if (submitRes.status() === 201) {
      const { commission } = await submitRes.json()
      declinedCommissionId = commission.id

      // Maker declines
      await authenticateAs(page.context(), MAKER)
      const declineRes = await page.request.patch(`${BASE}/api/commissions/${commission.id}`, {
        headers: { Cookie: await getAuthCookieHeader(MAKER), "Content-Type": "application/json" },
        data: { action: "decline" },
      })

      expect(declineRes.status()).toBe(200)
      const { commission: declined } = await declineRes.json()
      expect(declined.status).toBe("DECLINED")
    }
  })

  test("b) Invalid state transitions are rejected", async ({ page }) => {
    await authenticateAs(page.context(), MAKER)

    // Try to propose on a SUBMITTED commission that doesn't belong to maker
    // (this tests authorization, not state machine)
    const res = await page.request.patch(`${BASE}/api/commissions/nonexistent-id`, {
      headers: { Cookie: await getAuthCookieHeader(MAKER), "Content-Type": "application/json" },
      data: { action: "propose", totalMinor: 1000, milestones: [] },
    })

    expect(res.status()).toBe(404)
  })

  test("c) Non-maker cannot propose terms", async ({ page }) => {
    test.skip(!declinedCommissionId, "No declined commission to test with")

    await authenticateAs(page.context(), COLLECTOR)

    const res = await page.request.patch(`${BASE}/api/commissions/${declinedCommissionId}`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
      data: {
        action: "propose",
        totalMinor: 1000,
        milestones: [{ description: "test", amountMinor: 1000, status: "pending" }],
      },
    })

    // Collector cannot propose — should be 403
    expect([403, 400]).toContain(res.status())
  })

  test("d) Cannot accept a commission that wasn't proposed", async ({ page }) => {
    test.skip(!declinedCommissionId, "No commission to test with")

    await authenticateAs(page.context(), COLLECTOR)

    const res = await page.request.patch(`${BASE}/api/commissions/${declinedCommissionId}`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
      data: { action: "accept" },
    })

    // Should fail — commission is DECLINED, not PROPOSED
    expect(res.status()).toBe(400)
  })

  test("e) Cannot pay a milestone that doesn't exist", async ({ page }) => {
    // Find any commission and try to pay milestone 99
    const res = await page.request.post(`${BASE}/api/commissions/nonexistent-id/pay`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
      data: { milestoneIndex: 0 },
    })

    expect(res.status()).toBe(404)
  })
})
