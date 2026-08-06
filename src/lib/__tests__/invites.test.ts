/**
 * Unit tests: invites.ts (M2 — invite-only access flow)
 *
 * Tests code generation, redemption success/failure paths, the atomic maxUses
 * guard, and role-upgrade semantics. Uses mocked Prisma.
 */
import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("@/lib/prisma", () => ({
  prisma: {
    inviteCode: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
    user: { findUnique: vi.fn(), upsert: vi.fn() },
    inviteRedemption: { create: vi.fn() },
  },
}))

import { prisma } from "@/lib/prisma"
import { generateInviteCode, normalizeCode, redeemInvite, upgradeRole } from "@/lib/invites"

const mockFindInvite = prisma.inviteCode.findUnique as ReturnType<typeof vi.fn>
const mockClaim = prisma.inviteCode.updateMany as ReturnType<typeof vi.fn>
const mockRollback = prisma.inviteCode.update as ReturnType<typeof vi.fn>
const mockFindUser = prisma.user.findUnique as ReturnType<typeof vi.fn>
const mockUpsertUser = prisma.user.upsert as ReturnType<typeof vi.fn>
const mockRedemption = prisma.inviteRedemption.create as ReturnType<typeof vi.fn>

// The mocked prisma object, cast to the shape redeemInvite expects.
const mockPrisma = prisma as unknown as Parameters<typeof redeemInvite>[0]

function validInvite(overrides: Record<string, unknown> = {}) {
  return {
    id: "invite-1",
    code: "ATELIER-ABCD2345",
    role: "COLLECTOR",
    maxUses: 1,
    usedCount: 0,
    expiresAt: null,
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  mockClaim.mockResolvedValue({ count: 1 })
  mockUpsertUser.mockImplementation(({ create }) => Promise.resolve({ id: "u1", ...create }))
  mockRedemption.mockResolvedValue({ id: "r1" })
})

describe("generateInviteCode", () => {
  it("produces ATELIER- prefixed codes of the expected length", () => {
    const code = generateInviteCode()
    expect(code).toMatch(/^ATELIER-[A-HJ-NP-Z2-9]{8}$/)
    // unambiguous alphabet in the random segment (no 0/O/1/I/L)
    expect(code.slice("ATELIER-".length)).not.toMatch(/[01ILO]/)
  })

  it("produces distinct codes", () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateInviteCode()))
    expect(codes.size).toBe(50)
  })
})

describe("normalizeCode", () => {
  it("uppercases, trims, and strips internal whitespace", () => {
    expect(normalizeCode("  atelier- abcd 2345 ")).toBe("ATELIER-ABCD2345")
  })
})

describe("redeemInvite", () => {
  it("redeems a valid invite, creating the user with the invited role", async () => {
    mockFindInvite.mockResolvedValue(validInvite())
    mockFindUser.mockResolvedValue(null)

    const result = await redeemInvite(mockPrisma, {
      code: "atelier-abcd2345",
      email: " New@Example.com ",
    })

    expect(result).toEqual({ ok: true, role: "COLLECTOR", createdUser: true })
    expect(mockUpsertUser).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email: "new@example.com" },
        create: expect.objectContaining({ role: "COLLECTOR" }),
      }),
    )
    expect(mockRedemption).toHaveBeenCalledWith(
      expect.objectContaining({ data: { inviteId: "invite-1", userId: "u1", email: "new@example.com" } }),
    )
  })

  it("rejects an unknown code", async () => {
    mockFindInvite.mockResolvedValue(null)
    const result = await redeemInvite(mockPrisma, { code: "ATELIER-NOPE1234", email: "a@b.com" })
    expect(result).toEqual({ ok: false, error: "invalid", status: 403 })
    expect(mockClaim).not.toHaveBeenCalled()
  })

  it("rejects an expired code", async () => {
    mockFindInvite.mockResolvedValue(
      validInvite({ expiresAt: new Date(Date.now() - 1000) }),
    )
    const result = await redeemInvite(mockPrisma, { code: "ATELIER-ABCD2345", email: "a@b.com" })
    expect(result).toEqual({ ok: false, error: "expired", status: 403 })
    expect(mockClaim).not.toHaveBeenCalled()
  })

  it("rejects a fully-used code via the atomic guard", async () => {
    mockFindInvite.mockResolvedValue(validInvite({ usedCount: 1 }))
    mockClaim.mockResolvedValue({ count: 0 })

    const result = await redeemInvite(mockPrisma, { code: "ATELIER-ABCD2345", email: "a@b.com" })
    expect(result).toEqual({ ok: false, error: "max_uses", status: 403 })
  })

  it("claims atomically with a usedCount < maxUses guard", async () => {
    mockFindInvite.mockResolvedValue(validInvite({ maxUses: 3, usedCount: 2 }))
    mockFindUser.mockResolvedValue(null)

    await redeemInvite(mockPrisma, { code: "ATELIER-ABCD2345", email: "a@b.com" })

    expect(mockClaim).toHaveBeenCalledWith({
      where: { id: "invite-1", usedCount: { lt: 3 } },
      data: { usedCount: { increment: 1 } },
    })
  })

  it("rolls back the claim when user creation fails", async () => {
    mockFindInvite.mockResolvedValue(validInvite())
    mockUpsertUser.mockRejectedValue(new Error("db down"))

    await expect(
      redeemInvite(mockPrisma, { code: "ATELIER-ABCD2345", email: "a@b.com" }),
    ).rejects.toThrow("db down")

    expect(mockRollback).toHaveBeenCalledWith({
      where: { id: "invite-1" },
      data: { usedCount: { decrement: 1 } },
    })
  })
})

describe("upgradeRole", () => {
  it("upgrades GUEST → invited role", () => {
    expect(upgradeRole("GUEST", "COLLECTOR")).toBe("COLLECTOR")
    expect(upgradeRole("COLLECTOR", "MAKER")).toBe("MAKER")
  })

  it("never downgrades a higher role", () => {
    expect(upgradeRole("MAKER", "COLLECTOR")).toBe("MAKER")
    expect(upgradeRole("CURATOR", "MAKER")).toBe("CURATOR")
  })

  it("ADMIN is absolute in both directions", () => {
    expect(upgradeRole("ADMIN", "GUEST")).toBe("ADMIN")
    expect(upgradeRole("GUEST", "ADMIN")).toBe("ADMIN")
  })
})
