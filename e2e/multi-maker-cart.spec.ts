/**
 * P1.1 / P0.1 — Multi-maker cart constraint
 *
 * Tests:
 *   a) Adding an item from a second maker returns 409 conflict
 *   b) forceSingleMaker=true clears previous cart and adds new item
 *   c) Single-maker cart works normally
 */
import { test, expect } from "@playwright/test"
import { authenticateAs, getAuthCookieHeader, type TestUser } from "./setup/auth"

const BASE = "http://localhost:3000"

const COLLECTOR: TestUser = {
  id: "e2e_collector", email: "collector@atelier.test", name: "E2E Collector", role: "COLLECTOR",
}

let vaseVariantId: string
let bowlVariantId: string

test.describe("Multi-Maker Cart Constraint (P0.1)", () => {
  test.beforeAll(async ({ request }) => {
    // Get variant IDs for both works
    const header = await getAuthCookieHeader(COLLECTOR)

    // Vase (maker 1)
    const vaseWork = await request.get(`${BASE}/api/works`, { headers: { Cookie: header } })
    const { works } = await vaseWork.json()
    const vase = works.find((w: any) => w.slug === "test-ceramic-vase")
    if (vase) {
      const vRes = await request.get(`${BASE}/api/works/${vase.slug}/variants`, { headers: { Cookie: header } })
      const { variants } = await vRes.json()
      if (variants.length) vaseVariantId = variants[0].id
    }

    // Bowl (maker 2)
    const bowl = works.find((w: any) => w.slug === "test-wooden-bowl")
    if (bowl) {
      const bRes = await request.get(`${BASE}/api/works/${bowl.slug}/variants`, { headers: { Cookie: header } })
      const { variants } = await bRes.json()
      if (variants.length) bowlVariantId = variants[0].id
    }
  })

  test("a) Cross-maker add returns 409 conflict", async ({ page }) => {
    test.skip(!vaseVariantId || !bowlVariantId, "Test variants not found")

    await authenticateAs(page.context(), COLLECTOR)

    // Clear cart first
    await page.request.delete(`${BASE}/api/cart?id=clear-all`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
    }).catch(() => {})

    // Add item from maker 1
    const add1 = await page.request.post(`${BASE}/api/cart`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
      data: { workVariantId: vaseVariantId, quantity: 1 },
    })
    expect(add1.status()).toBe(200)

    // Try adding item from maker 2 — should conflict
    const add2 = await page.request.post(`${BASE}/api/cart`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
      data: { workVariantId: bowlVariantId, quantity: 1 },
    })
    expect(add2.status()).toBe(409)

    const conflict = await add2.json()
    expect(conflict.conflict).toBe("different_maker")
    expect(conflict.message).toContain("different maker")
  })

  test("b) forceSingleMaker=true clears previous cart and starts fresh", async ({ page }) => {
    test.skip(!vaseVariantId || !bowlVariantId, "Test variants not found")

    await authenticateAs(page.context(), COLLECTOR)

    // Start with maker 1 item
    await page.request.post(`${BASE}/api/cart`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
      data: { workVariantId: vaseVariantId, quantity: 1 },
    })

    // Force-switch to maker 2
    const res = await page.request.post(`${BASE}/api/cart`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
      data: { workVariantId: bowlVariantId, quantity: 1, forceSingleMaker: true },
    })
    expect(res.status()).toBe(200)

    // Cart should now only contain maker 2's item
    const cartRes = await page.request.get(`${BASE}/api/cart`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
    })
    const { cart } = await cartRes.json()

    // Should have exactly 1 item from maker 2
    const makerIds = new Set(
      cart.items.map((i: any) => i.variant?.work?.makerId)
    )
    expect(makerIds.size).toBe(1)
  })

  test("c) Single-maker cart works normally after resolve", async ({ page }) => {
    test.skip(!vaseVariantId, "Test variant not found")

    await authenticateAs(page.context(), COLLECTOR)

    // Clear and start fresh
    await page.request.post(`${BASE}/api/cart`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
      data: { workVariantId: vaseVariantId, quantity: 1, forceSingleMaker: true },
    })

    // Add same maker again — should work
    const add2 = await page.request.post(`${BASE}/api/cart`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
      data: { workVariantId: vaseVariantId, quantity: 2 },
    })
    expect(add2.status()).toBe(200)

    const cartRes = await page.request.get(`${BASE}/api/cart`, {
      headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
    })
    const { cart } = await cartRes.json()
    expect(cart.items.length).toBe(1)
    expect(cart.items[0].quantity).toBe(3) // 1 + 2
  })
})
