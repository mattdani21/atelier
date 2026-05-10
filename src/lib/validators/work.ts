import { z } from "zod"

export const editionKinds = ["ONE_OF_ONE", "LIMITED", "OPEN", "MADE_TO_ORDER"] as const

export const createWorkSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  editionKind: z.enum(editionKinds),
  editionSize: z.number().int().min(1).max(10000).optional(),
  leadTimeDays: z.number().int().min(1).max(365).default(14),
})

export const updateWorkSchema = createWorkSchema.partial().extend({
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
})

export const createVariantSchema = z.object({
  sku: z.string().max(100).optional(),
  attributes: z.record(z.string(), z.string()).optional(),
  priceMinor: z.number().int().min(0),
  currency: z.enum(["USD"]).default("USD"),
  stock: z.number().int().min(0).default(0),
  madeToOrder: z.boolean().default(true),
})

export const addMaterialSchema = z.object({
  name: z.string().min(1).max(200),
  origin: z.string().max(200).optional(),
  percentage: z.number().int().min(1).max(100).optional(),
})

export const addMediaSchema = z.object({
  url: z.string().url(),
  kind: z.enum(["PHOTO", "VIDEO", "THREE_SIXTY"]).default("PHOTO"),
  width: z.number().int().optional(),
  height: z.number().int().optional(),
  altText: z.string().max(500).optional(),
})

export const updateProcessNotesSchema = z.object({
  hours: z.number().int().min(0).optional(),
  technique: z.string().max(1000).optional(),
  notes: z.string().max(5000).optional(),
  photoUrls: z.array(z.string().url()).max(20).optional(),
})

export type CreateWorkInput = z.infer<typeof createWorkSchema>
export type UpdateWorkInput = z.infer<typeof updateWorkSchema>
export type CreateVariantInput = z.infer<typeof createVariantSchema>
