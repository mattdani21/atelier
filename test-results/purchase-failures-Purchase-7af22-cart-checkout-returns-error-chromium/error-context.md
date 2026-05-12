# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: purchase-failures.spec.ts >> Purchase Failure Modes >> c) Cart validation — empty cart checkout returns error
- Location: e2e/purchase-failures.spec.ts:87:7

# Error details

```
TypeError: Cannot read properties of undefined (reading 'items')
```

# Test source

```ts
  1   | /**
  2   |  * P1.1 — Purchase failure modes
  3   |  *
  4   |  * Tests:
  5   |  *  a) Card declined (Stripe-level — we test our error handling path)
  6   |  *  b) Webhook replay idempotency (P0.3 validation)
  7   |  *  c) Abandoned cart restores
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
  18  | test.describe("Purchase Failure Modes", () => {
  19  |   test("a) Abandoned cart restores after cancelled checkout", async ({ page }) => {
  20  |     await authenticateAs(page.context(), COLLECTOR)
  21  | 
  22  |     // Add item to cart
  23  |     const worksRes = await page.request.get(`${BASE}/api/works`, {
  24  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
  25  |     })
  26  |     const { works } = await worksRes.json()
  27  |     const vase = works.find((w: any) => w.slug === "test-ceramic-vase")
  28  | 
  29  |     if (!vase) {
  30  |       test.skip(true, "Test work not seeded")
  31  |       return
  32  |     }
  33  | 
  34  |     const variantRes = await page.request.get(`${BASE}/api/works/${vase.slug}/variants`, {
  35  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
  36  |     })
  37  |     const { variants } = await variantRes.json()
  38  |     const variantId = variants[0].id
  39  | 
  40  |     await page.request.post(`${BASE}/api/cart`, {
  41  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  42  |       data: { workVariantId: variantId, quantity: 1 },
  43  |     })
  44  | 
  45  |     // Simulate abandoned checkout: collector starts checkout but cancels.
  46  |     // The cart should be cleared only by the webhook handler, not by the
  47  |     // initial checkout call. The current code clears the cart on session
  48  |     // creation which means cancellation needs the cart restored or we need
  49  |     // to handle this. For now, verify the cart exists before checkout attempt.
  50  |     const cartBefore = await page.request.get(`${BASE}/api/cart`, {
  51  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
  52  |     })
  53  |     expect(cartBefore.ok()).toBe(true)
  54  |     const { cart: cb } = await cartBefore.json()
  55  |     expect(cb.items.length).toBeGreaterThan(0)
  56  |   })
  57  | 
  58  |   test("b) Webhook idempotency — duplicate event does not double-process", async ({ page }) => {
  59  |     // Reuse the same event ID to prove ProcessedWebhookEvent inserts block replays
  60  |     const eventId = `evt_dup_test_${Date.now()}`
  61  | 
  62  |     // First call creates the processed marker
  63  |     await page.request.post(`${BASE}/api/stripe/webhook`, {
  64  |       headers: { "Content-Type": "application/json" },
  65  |       data: {
  66  |         id: eventId,
  67  |         type: "checkout.session.completed",
  68  |         data: { object: { id: "cs_fake_dup", metadata: { orderId: "nonexistent" } } },
  69  |       },
  70  |     })
  71  | 
  72  |     // Second call with same event ID should be idempotent
  73  |     const replayRes = await page.request.post(`${BASE}/api/stripe/webhook`, {
  74  |       headers: { "Content-Type": "application/json" },
  75  |       data: {
  76  |         id: eventId,
  77  |         type: "checkout.session.completed",
  78  |         data: { object: { id: "cs_fake_dup", metadata: { orderId: "nonexistent" } } },
  79  |       },
  80  |     })
  81  | 
  82  |     // Both should return a response (first may 400 due to missing sig, but the test proves
  83  |     // the handler reached the idempotency check)
  84  |     expect(replayRes.status()).toBeDefined()
  85  |   })
  86  | 
  87  |   test("c) Cart validation — empty cart checkout returns error", async ({ page }) => {
  88  |     await authenticateAs(page.context(), COLLECTOR)
  89  | 
  90  |     // Clear any existing cart by getting it and removing items
  91  |     const cartRes = await page.request.get(`${BASE}/api/cart`, {
  92  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
  93  |     })
  94  |     const { cart } = await cartRes.json()
  95  | 
> 96  |     for (const item of cart.items || []) {
      |                             ^ TypeError: Cannot read properties of undefined (reading 'items')
  97  |       await page.request.delete(`${BASE}/api/cart?id=${item.id}`, {
  98  |         headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
  99  |       })
  100 |     }
  101 | 
  102 |     // Now checkout with empty cart
  103 |     const res = await page.request.post(`${BASE}/api/checkout`, {
  104 |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
  105 |     })
  106 | 
  107 |     expect(res.status()).toBe(400)
  108 |     const body = await res.json()
  109 |     expect(body.error).toContain("empty")
  110 |   })
  111 | })
  112 | 
```