import { z } from "zod"

/** Roles an admin can issue an invite for. GUEST is never issuable. */
export const inviteRoleSchema = z.enum(["COLLECTOR", "MAKER", "CURATOR", "ADMIN"])

export const createInviteSchema = z
  .object({
    role: inviteRoleSchema.default("COLLECTOR"),
    maxUses: z.number().int().min(1).max(1000).default(1),
    expiresInDays: z.number().int().min(1).max(365).optional(),
    count: z.number().int().min(1).max(50).default(1),
  })
  .strict()

export const redeemInviteSchema = z
  .object({
    code: z.string().trim().min(4).max(64),
    email: z.string().trim().email().max(254),
  })
  .strict()

export type CreateInviteInput = z.infer<typeof createInviteSchema>
export type RedeemInviteInput = z.infer<typeof redeemInviteSchema>
