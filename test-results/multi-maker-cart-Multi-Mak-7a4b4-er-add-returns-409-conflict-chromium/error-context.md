# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: multi-maker-cart.spec.ts >> Multi-Maker Cart Constraint (P0.1) >> a) Cross-maker add returns 409 conflict
- Location: e2e/multi-maker-cart.spec.ts:45:7

# Error details

```
SyntaxError: Unexpected end of JSON input
```

# Test source

```ts
  1   | /**
  2   |  * P1.1 / P0.1 — Multi-maker cart constraint
  3   |  *
  4   |  * Tests:
  5   |  *   a) Adding an item from a second maker returns 409 conflict
  6   |  *   b) forceSingleMaker=true clears previous cart and adds new item
  7   |  *   c) Single-maker cart works normally
  8   |  */
  9   | import { test, expect } from "@playwright/test"
  10  | import { authenticateAs, getAuthCookieHeader, type TestUser } from "./setup/auth"
  11  | 
  12  | const BASE = "http://localhost:3000"
  13  | 
  14  | const COLLECTOR: TestUser = {
  15  |   id: "e2e_collector", email: "collector@atelier.test", name: "E2E Collector", role: "COLLECTOR",
  16  | }
  17  | 
  18  | let vaseVariantId: string
  19  | let bowlVariantId: string
  20  | 
  21  | test.describe("Multi-Maker Cart Constraint (P0.1)", () => {
  22  |   test.beforeAll(async ({ request }) => {
  23  |     // Get variant IDs for both works
  24  |     const header = await getAuthCookieHeader(COLLECTOR)
  25  | 
  26  |     // Vase (maker 1)
  27  |     const vaseWork = await request.get(`${BASE}/api/works`, { headers: { Cookie: header } })
  28  |     const { works } = await vaseWork.json()
  29  |     const vase = works.find((w: any) => w.slug === "test-ceramic-vase")
  30  |     if (vase) {
  31  |       const vRes = await request.get(`${BASE}/api/works/${vase.slug}/variants`, { headers: { Cookie: header } })
> 32  |       const { variants } = await vRes.json()
      |                            ^ SyntaxError: Unexpected end of JSON input
  33  |       if (variants.length) vaseVariantId = variants[0].id
  34  |     }
  35  | 
  36  |     // Bowl (maker 2)
  37  |     const bowl = works.find((w: any) => w.slug === "test-wooden-bowl")
  38  |     if (bowl) {
  39  |       const bRes = await request.get(`${BASE}/api/works/${bowl.slug}/variants`, { headers: { Cookie: header } })
  40  |       const { variants } = await bRes.json()
  41  |       if (variants.length) bowlVariantId = variants[0].id
  42  |     }
  43  |   })
  44  | 
  45  |   test("a) Cross-maker add returns 409 conflict", async ({ page }) => {
  46  |     test.skip(!vaseVariantId || !bowlVariantId, "Test variants not found")
  47  | 
  48  |     await authenticateAs(page.context(), COLLECTOR)
  49  | 
  50  |     // Clear cart first
  51  |     await page.request.delete(`${BASE}/api/cart?id=clear-all`, {
  52  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
  53  |     }).catch(() => {})
  54  | 
  55  |     // Add item from maker 1
  56  |     const add1 = await page.request.post(`${BASE}/api/cart`, {
  57  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  58  |       data: { workVariantId: vaseVariantId, quantity: 1 },
  59  |     })
  60  |     expect(add1.status()).toBe(200)
  61  | 
  62  |     // Try adding item from maker 2 — should conflict
  63  |     const add2 = await page.request.post(`${BASE}/api/cart`, {
  64  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  65  |       data: { workVariantId: bowlVariantId, quantity: 1 },
  66  |     })
  67  |     expect(add2.status()).toBe(409)
  68  | 
  69  |     const conflict = await add2.json()
  70  |     expect(conflict.conflict).toBe("different_maker")
  71  |     expect(conflict.message).toContain("different maker")
  72  |   })
  73  | 
  74  |   test("b) forceSingleMaker=true clears previous cart and starts fresh", async ({ page }) => {
  75  |     test.skip(!vaseVariantId || !bowlVariantId, "Test variants not found")
  76  | 
  77  |     await authenticateAs(page.context(), COLLECTOR)
  78  | 
  79  |     // Start with maker 1 item
  80  |     await page.request.post(`${BASE}/api/cart`, {
  81  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  82  |       data: { workVariantId: vaseVariantId, quantity: 1 },
  83  |     })
  84  | 
  85  |     // Force-switch to maker 2
  86  |     const res = await page.request.post(`${BASE}/api/cart`, {
  87  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  88  |       data: { workVariantId: bowlVariantId, quantity: 1, forceSingleMaker: true },
  89  |     })
  90  |     expect(res.status()).toBe(200)
  91  | 
  92  |     // Cart should now only contain maker 2's item
  93  |     const cartRes = await page.request.get(`${BASE}/api/cart`, {
  94  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
  95  |     })
  96  |     const { cart } = await cartRes.json()
  97  | 
  98  |     // Should have exactly 1 item from maker 2
  99  |     const makerIds = new Set(
  100 |       cart.items.map((i: any) => i.variant?.work?.makerId)
  101 |     )
  102 |     expect(makerIds.size).toBe(1)
  103 |   })
  104 | 
  105 |   test("c) Single-maker cart works normally after resolve", async ({ page }) => {
  106 |     test.skip(!vaseVariantId, "Test variant not found")
  107 | 
  108 |     await authenticateAs(page.context(), COLLECTOR)
  109 | 
  110 |     // Clear and start fresh
  111 |     await page.request.post(`${BASE}/api/cart`, {
  112 |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  113 |       data: { workVariantId: vaseVariantId, quantity: 1, forceSingleMaker: true },
  114 |     })
  115 | 
  116 |     // Add same maker again — should work
  117 |     const add2 = await page.request.post(`${BASE}/api/cart`, {
  118 |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  119 |       data: { workVariantId: vaseVariantId, quantity: 2 },
  120 |     })
  121 |     expect(add2.status()).toBe(200)
  122 | 
  123 |     const cartRes = await page.request.get(`${BASE}/api/cart`, {
  124 |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
  125 |     })
  126 |     const { cart } = await cartRes.json()
  127 |     expect(cart.items.length).toBe(1)
  128 |     expect(cart.items[0].quantity).toBe(3) // 1 + 2
  129 |   })
  130 | })
  131 | 
```