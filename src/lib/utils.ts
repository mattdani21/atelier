import { type ClassValue } from "clsx"

// No external deps — pure utilities
export function cn(...classes: (ClassValue | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ")
}

export function formatCurrency(minorUnits: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(minorUnits / 100)
}

export function formatLeadTime(days: number): string {
  if (days <= 1) return "Ships in 1 day"
  if (days <= 7) return `Ships in ${days} days`
  const weeks = Math.round(days / 7)
  return `Ships in ${weeks} ${weeks === 1 ? "week" : "weeks"}`
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
}
