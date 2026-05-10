import { z } from "zod"

export const submitCommissionSchema = z.object({
  makerId: z.string(),
  brief: z.string().min(20, "Please describe what you'd like (at least 20 characters)").max(3000),
  referenceUrls: z.array(z.string().url()).max(10).optional(),
  budgetBand: z.string().max(100).optional(),
})

export const proposeCommissionSchema = z.object({
  totalMinor: z.number().int().min(100), // At least $1
  currency: z.enum(["USD"]).default("USD"),
  milestones: z.array(z.object({
    description: z.string().min(1).max(500),
    amountMinor: z.number().int().min(100),
    dueAt: z.string().optional(), // ISO date
  })).min(1).max(5),
  notes: z.string().max(2000).optional(),
})

export type SubmitCommissionInput = z.infer<typeof submitCommissionSchema>
export type ProposeCommissionInput = z.infer<typeof proposeCommissionSchema>
