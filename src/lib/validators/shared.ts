import { z } from "zod"

export const currencySchema = z.enum(["USD"])
export const moneySchema = z.number().int().min(0) // minor units

export const slugSchema = z
  .string()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be lowercase alphanumeric with hyphens")

export const imageUrlSchema = z.string().url().or(z.string().startsWith("/"))
