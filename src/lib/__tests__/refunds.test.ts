/**
 * Unit tests: refunds.ts (P1.4)
 *
 * Tests refund policy logic, amount calculation, and edge cases.
 * Uses mocked Prisma — avoids actual Stripe calls.
 */
import { describe, it, expect, vi, beforeEach } from "vitest"

// Mock Stripe before any imports that use it
vi.mock("stripe", () => ({
  default: vi.fn(() => ({
    checkout: { sessions: { retrieve: vi.fn().mockRejectedValue(new Error("No Stripe in test")) } },
    refunds: { create: vi.fn().mockRejectedValue(new Error("No Stripe in test")) },
  })),
}))

vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: { findUnique: vi.fn(), update: vi.fn() },
    auditLog: { create: vi.fn(), findFirst: vi.fn() },
    workVariant: { update: vi.fn() },
  },
}))
vi.mock("@/lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  businessEvent: vi.fn(),
}))

import { prisma } from "@/lib/prisma"
import { processRefund, getRefundEligibility } from "@/lib/refunds"

const mockFindUnique = prisma.order.findUnique as ReturnType<typeof vi.fn>
const mockUpdate = prisma.order.update as ReturnType<typeof vi.fn>
const mockAuditCreate = prisma.auditLog.create as ReturnType<typeof vi.fn>

// Helper: build a realistic order for testing refund logic
function buildOrder(overrides: Record<string, any> = {}) {
  return {
    id: "order-test-1",
    stripeSessionId: "cs_test_abc123",
    status: "CONFIRMED",
    totalMinor: 150000,
    createdAt: new Date(Date.now() - 86400000), // 1 day ago
    items: [
      {
        id: "item-1",
        priceMinor: 100000,
        orderId: "order-test-1",
        workVariantId: "v1",
        makerId: "maker-1",
        variant: {
          work: {
            editionKind: "OPEN",
            status: "PUBLISHED",
            title: "Test Vase",
            maker: { stripeAccountId: "acct_test123", platformFeeBps: 1200 },
            provenanceCertificates: [{ pdfUrl: "gs://bucket/certs/cert-1.pdf" }],
          },
        },
      },
      {
        id: "item-2",
        priceMinor: 50000,
        orderId: "order-test-1",
        workVariantId: "v2",
        makerId: "maker-2",
        variant: {
          work: {
            editionKind: "MADE_TO_ORDER",
            status: "PUBLISHED",
            title: "Custom Bowl",
            maker: { stripeAccountId: "acct_test456", platformFeeBps: 1000 },
            provenanceCertificates: [],
          },
        },
      },
    ],
    ...overrides,
  }
}

describe("processRefund", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns error for non-existent order", async () => {
    mockFindUnique.mockResolvedValue(null)
    const result = await processRefund({
      orderId: "nonexistent",
      amountMinor: 0,
      reason: "test",
      source: "admin",
      actorId: "admin-1",
    })
    expect(result.success).toBe(false)
    expect(result.error).toBe("Order not found")
  })

  it("returns error for already cancelled order", async () => {
    mockFindUnique.mockResolvedValue(buildOrder({ status: "CANCELLED" }))
    const result = await processRefund({
      orderId: "order-test-1",
      amountMinor: 0,
      reason: "test",
      source: "admin",
      actorId: "admin-1",
    })
    expect(result.success).toBe(false)
    expect(result.error).toContain("already cancelled")
  })

  it("returns error when order has no Stripe session", async () => {
    mockFindUnique.mockResolvedValue(buildOrder({ stripeSessionId: null }))
    const result = await processRefund({
      orderId: "order-test-1",
      amountMinor: 0,
      reason: "test",
      source: "admin",
      actorId: "admin-1",
    })
    expect(result.success).toBe(false)
    expect(result.error).toContain("Stripe")
  })

  it("returns error when refund items don't match any order items", async () => {
    mockFindUnique.mockResolvedValue(buildOrder())
    const result = await processRefund({
      orderId: "order-test-1",
      amountMinor: 0,
      reason: "test",
      source: "admin",
      actorId: "admin-1",
      refundItemIds: ["nonexistent-item"],
    })
    expect(result.success).toBe(false)
    expect(result.error).toBe("No items to refund")
  })

  describe("refund amount calculation", () => {
    it("full refund (amountMinor=0) refunds all item prices", async () => {
      // We only test the calculation logic — the Stripe call will fail in test
      // but we verify the order state update and audit log happen
      mockFindUnique.mockResolvedValue(buildOrder())
      mockUpdate.mockResolvedValue({ id: "order-test-1", status: "CANCELLED" })
      mockAuditCreate.mockResolvedValue({})

      // The Stripe call will throw (no real keys), but the function continues
      const result = await processRefund({
        orderId: "order-test-1",
        amountMinor: 0,
        reason: "Full refund — customer request",
        source: "collector_request",
        actorId: "collector-1",
      })

      // Even if Stripe fails, the local state update should happen
      // (the function catches Stripe errors and continues)
      expect(mockUpdate).toHaveBeenCalled()
      expect(mockAuditCreate).toHaveBeenCalled()

      const auditCall = mockAuditCreate.mock.calls[0][0]
      expect(auditCall.data.action).toBe("order.refunded")
      // Full refund amount should equal total of all items (100000 + 50000)
      expect(auditCall.data.metadata.amountMinor).toBe(150000)
    })

    it("partial refund respects amountMinor cap", async () => {
      mockFindUnique.mockResolvedValue(buildOrder())
      mockUpdate.mockResolvedValue({ id: "order-test-1", status: "DISPUTED" })
      mockAuditCreate.mockResolvedValue({})

      const result = await processRefund({
        orderId: "order-test-1",
        amountMinor: 30000, // Less than total
        reason: "Partial refund",
        source: "admin",
        actorId: "admin-1",
      })

      expect(mockAuditCreate).toHaveBeenCalled()
      const auditCall = mockAuditCreate.mock.calls[0][0]
      expect(auditCall.data.metadata.amountMinor).toBe(30000)
    })

    it("partial refund on specific items", async () => {
      mockFindUnique.mockResolvedValue(buildOrder())
      mockUpdate.mockResolvedValue({ id: "order-test-1", status: "DISPUTED" })
      mockAuditCreate.mockResolvedValue({})

      // Refund only the second item
      await processRefund({
        orderId: "order-test-1",
        amountMinor: 0,
        reason: "Refund on item 2",
        source: "maker",
        actorId: "maker-1",
        refundItemIds: ["item-2"],
      })

      const auditCall = mockAuditCreate.mock.calls[0][0]
      expect(auditCall.data.metadata.amountMinor).toBe(50000)
      expect(auditCall.data.metadata.itemIds).toEqual(["item-2"])
      expect(auditCall.data.metadata.allItemsRefunded).toBe(false)
    })

    it("full item refund sets order to CANCELLED", async () => {
      mockFindUnique.mockResolvedValue(buildOrder())
      mockUpdate.mockResolvedValue({ id: "order-test-1", status: "CANCELLED" })
      mockAuditCreate.mockResolvedValue({})

      await processRefund({
        orderId: "order-test-1",
        amountMinor: 0,
        reason: "Full refund",
        source: "admin",
        actorId: "admin-1",
      })

      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "order-test-1" },
          data: expect.objectContaining({ status: "CANCELLED" }),
        })
      )
    })

    it("partial item refund sets order to DISPUTED", async () => {
      mockFindUnique.mockResolvedValue(buildOrder())
      mockUpdate.mockResolvedValue({ id: "order-test-1", status: "DISPUTED" })
      mockAuditCreate.mockResolvedValue({})

      await processRefund({
        orderId: "order-test-1",
        amountMinor: 0,
        reason: "Partial refund",
        source: "admin",
        actorId: "admin-1",
        refundItemIds: ["item-1"],
      })

      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: "DISPUTED" }),
        })
      )
    })
  })

  describe("certificate voiding", () => {
    it("counts voided certificates from refunded items", async () => {
      mockFindUnique.mockResolvedValue(buildOrder())
      mockUpdate.mockResolvedValue({ id: "order-test-1", status: "CANCELLED" })
      mockAuditCreate.mockResolvedValue({})

      const result = await processRefund({
        orderId: "order-test-1",
        amountMinor: 0,
        reason: "Full refund",
        source: "admin",
        actorId: "admin-1",
      })

      // Item 1 has one certificate, item 2 has none
      expect(result.certificatesVoided).toBe(1)
    })
  })
})

describe("getRefundEligibility", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns not eligible for non-existent order", async () => {
    mockFindUnique.mockResolvedValue(null)
    const result = await getRefundEligibility("nonexistent")
    expect(result.eligible).toBe(false)
  })

  it("returns not eligible for cancelled order", async () => {
    mockFindUnique.mockResolvedValue(buildOrder({ status: "CANCELLED" }))
    const result = await getRefundEligibility("order-test-1")
    expect(result.eligible).toBe(false)
  })

  it("MTO items past 48 hours get restriction", async () => {
    // Order placed 72 hours ago, MTO item
    mockFindUnique.mockResolvedValue(buildOrder({
      createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000),
      status: "CONFIRMED",
    }))
    const result = await getRefundEligibility("order-test-1")
    // Should still be eligible (admin override allowed) but with restrictions
    expect(result.eligible).toBe(true)
    expect(result.restrictions.length).toBeGreaterThan(0)
    expect(result.restrictions[0]).toContain("MTO")
    expect(result.restrictions[0]).toContain("Custom Bowl")
  })

  it("new MTO items within 48 hours have no MTO restriction", async () => {
    mockFindUnique.mockResolvedValue(buildOrder({
      createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
      status: "CONFIRMED",
    }))
    const result = await getRefundEligibility("order-test-1")
    const mtoRestrictions = result.restrictions.filter(r => r.includes("MTO"))
    expect(mtoRestrictions).toHaveLength(0)
  })

  it("shipped orders have shipping restriction", async () => {
    mockFindUnique.mockResolvedValue(buildOrder({ status: "SHIPPED" }))
    const result = await getRefundEligibility("order-test-1")
    expect(result.restrictions.length).toBeGreaterThan(0)
    expect(result.restrictions[0]).toContain("shipped")
  })

  it("refundable amount equals order total for confimed order", async () => {
    mockFindUnique.mockResolvedValue(buildOrder({ status: "CONFIRMED" }))
    const result = await getRefundEligibility("order-test-1")
    expect(result.maxRefundMinor).toBe(150000)
  })
})
