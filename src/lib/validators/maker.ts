import { z } from "zod"

export const updateMakerProfileSchema = z.object({
  bio: z.string().max(2000).optional(),
  story: z.string().max(10000).optional(),
  region: z.string().max(100).optional(),
  craftCategory: z.string().max(100).optional(),
  portraitUrl: z.string().url().optional().or(z.literal("")),
  workshopPhotos: z.array(z.string().url()).max(10).optional(),
  acceptsCommissions: z.boolean().optional(),
  leadTimeBaseDays: z.number().int().min(1).max(365).optional(),
  shippingOrigin: z.string().max(2).optional(), // ISO country code
})

export type UpdateMakerProfileInput = z.infer<typeof updateMakerProfileSchema>
