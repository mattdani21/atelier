import { z } from "zod"

export const craftCategories = [
  "leather", "wood", "ceramics", "metal", "textile",
  "jewellery", "glass", "paper", "mixed_media", "other",
] as const

export const submitApplicationSchema = z.object({
  // Identity
  fullName: z.string().min(2).max(200),
  email: z.string().email(),
  workshopName: z.string().min(1).max(200).optional(),

  // Craft
  craftCategory: z.enum(craftCategories),
  craftDescription: z.string().min(50, "Please tell us more about your craft (at least 50 characters)").max(2000),

  // Work samples
  workImageUrls: z.array(z.string().url()).min(5, "Please provide at least 5 images of your work").max(10),

  // Materials & process
  materialsStatement: z.string().min(20).max(1000),
  pricingRange: z.string().min(1).max(200),

  // External presence
  websiteUrl: z.string().url().optional().or(z.literal("")),
  instagramHandle: z.string().optional().or(z.literal("")),
  existingMarketplaces: z.string().max(500).optional().or(z.literal("")),

  // Statement
  whyAtelier: z.string().min(50, "Please share why you'd like to join (at least 50 characters)").max(2000),
})

export const reviewApplicationSchema = z.object({
  applicationId: z.string(),
  decision: z.enum(["ADMITTED", "DECLINED"]),
  juryNotes: z.string().max(2000).optional(),
})

export type SubmitApplicationInput = z.infer<typeof submitApplicationSchema>
export type ReviewApplicationInput = z.infer<typeof reviewApplicationSchema>
