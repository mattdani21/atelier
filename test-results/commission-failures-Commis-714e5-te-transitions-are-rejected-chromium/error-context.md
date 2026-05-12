# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: commission-failures.spec.ts >> Commission Failure Modes >> b) Invalid state transitions are rejected
- Location: e2e/commission-failures.spec.ts:61:7

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 404
Received: 401
```

# Test source

```ts
  1   | /**
  2   |  * P1.1 — Commission failure modes
  3   |  *
  4   |  * Tests:
  5   |  *  a) Maker declines brief
  6   |  *  b) Invalid state transitions
  7   |  *  c) Non-maker cannot propose / Non-collector cannot accept
  8   |  */
  9   | import { test, expect } from "@playwright/test"
  10  | import { authenticateAs, getAuthCookieHeader, type TestUser } from "./setup/auth"
  11  | 
  12  | const BASE = "http://localhost:3000"
  13  | 
  14  | const COLLECTOR: TestUser = {
  15  |   id: "e2e_collector", email: "collector@atelier.test", name: "E2E Collector", role: "COLLECTOR",
  16  | }
  17  | const MAKER: TestUser = {
  18  |   id: "e2e_maker", email: "maker@atelier.test", name: "E2E Maker", role: "MAKER",
  19  | }
  20  | 
  21  | let declinedCommissionId: string
  22  | 
  23  | test.describe("Commission Failure Modes", () => {
  24  |   test("a) Maker declines a brief", async ({ page }) => {
  25  |     await authenticateAs(page.context(), COLLECTOR)
  26  | 
  27  |     // Get maker
  28  |     const makerRes = await page.request.get(`${BASE}/api/makers/e2e_maker`, {
  29  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR) },
  30  |     })
  31  |     const { maker } = await makerRes.json()
  32  | 
  33  |     // Submit brief
  34  |     const submitRes = await page.request.post(`${BASE}/api/commissions`, {
  35  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  36  |       data: {
  37  |         makerId: maker.id,
  38  |         brief: "Can you make a life-size bronze elephant? Budget: $50.",
  39  |         referenceUrls: [],
  40  |         budgetBand: "0-100",
  41  |       },
  42  |     })
  43  | 
  44  |     if (submitRes.status() === 201) {
  45  |       const { commission } = await submitRes.json()
  46  |       declinedCommissionId = commission.id
  47  | 
  48  |       // Maker declines
  49  |       await authenticateAs(page.context(), MAKER)
  50  |       const declineRes = await page.request.patch(`${BASE}/api/commissions/${commission.id}`, {
  51  |         headers: { Cookie: await getAuthCookieHeader(MAKER), "Content-Type": "application/json" },
  52  |         data: { action: "decline" },
  53  |       })
  54  | 
  55  |       expect(declineRes.status()).toBe(200)
  56  |       const { commission: declined } = await declineRes.json()
  57  |       expect(declined.status).toBe("DECLINED")
  58  |     }
  59  |   })
  60  | 
  61  |   test("b) Invalid state transitions are rejected", async ({ page }) => {
  62  |     await authenticateAs(page.context(), MAKER)
  63  | 
  64  |     // Try to propose on a SUBMITTED commission that doesn't belong to maker
  65  |     // (this tests authorization, not state machine)
  66  |     const res = await page.request.patch(`${BASE}/api/commissions/nonexistent-id`, {
  67  |       headers: { Cookie: await getAuthCookieHeader(MAKER), "Content-Type": "application/json" },
  68  |       data: { action: "propose", totalMinor: 1000, milestones: [] },
  69  |     })
  70  | 
> 71  |     expect(res.status()).toBe(404)
      |                          ^ Error: expect(received).toBe(expected) // Object.is equality
  72  |   })
  73  | 
  74  |   test("c) Non-maker cannot propose terms", async ({ page }) => {
  75  |     test.skip(!declinedCommissionId, "No declined commission to test with")
  76  | 
  77  |     await authenticateAs(page.context(), COLLECTOR)
  78  | 
  79  |     const res = await page.request.patch(`${BASE}/api/commissions/${declinedCommissionId}`, {
  80  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  81  |       data: {
  82  |         action: "propose",
  83  |         totalMinor: 1000,
  84  |         milestones: [{ description: "test", amountMinor: 1000, status: "pending" }],
  85  |       },
  86  |     })
  87  | 
  88  |     // Collector cannot propose — should be 403
  89  |     expect([403, 400]).toContain(res.status())
  90  |   })
  91  | 
  92  |   test("d) Cannot accept a commission that wasn't proposed", async ({ page }) => {
  93  |     test.skip(!declinedCommissionId, "No commission to test with")
  94  | 
  95  |     await authenticateAs(page.context(), COLLECTOR)
  96  | 
  97  |     const res = await page.request.patch(`${BASE}/api/commissions/${declinedCommissionId}`, {
  98  |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  99  |       data: { action: "accept" },
  100 |     })
  101 | 
  102 |     // Should fail — commission is DECLINED, not PROPOSED
  103 |     expect(res.status()).toBe(400)
  104 |   })
  105 | 
  106 |   test("e) Cannot pay a milestone that doesn't exist", async ({ page }) => {
  107 |     // Find any commission and try to pay milestone 99
  108 |     const res = await page.request.post(`${BASE}/api/commissions/nonexistent-id/pay`, {
  109 |       headers: { Cookie: await getAuthCookieHeader(COLLECTOR), "Content-Type": "application/json" },
  110 |       data: { milestoneIndex: 0 },
  111 |     })
  112 | 
  113 |     expect(res.status()).toBe(404)
  114 |   })
  115 | })
  116 | 
```