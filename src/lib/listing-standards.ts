/**
 * Listing standards enforcement — P1.5
 *
 * A work cannot be published unless it meets minimum quality standards.
 * This validator checks the work against those standards and returns
 * a structured report of what passes, what fails, and why.
 *
 * Standards (spec §14 + P1.5):
 *  - ≥4 images
 *  - ≥3 materials with origin
 *  - Process hours recorded
 *  - Lead time set (>0 days)
 *  - Description/story ≥150 characters
 *  - At least 1 variant with price > 0
 *
 * Admin overrides are logged to the audit_log table.
 */
import { prisma } from "@/lib/prisma"

export interface StandardCheck {
  id: string           // Machine-readable key (e.g. "images", "materials")
  label: string         // Human-readable name
  passed: boolean
  detail: string        // What's currently present vs required
  required: string      // The rule (e.g. "≥4 images")
}

export interface StandardsReport {
  canPublish: boolean
  checks: StandardCheck[]
  adminOverridden?: boolean
  overrideReason?: string
}

/**
 * Check a work against listing standards.
 * Returns a report indicating whether the work can be published
 * and what needs to be fixed if not.
 */
export async function checkListingStandards(
  workId: string
): Promise<StandardsReport> {
  const work = await prisma.work.findUnique({
    where: { id: workId },
    include: {
      media: true,
      materials: true,
      processNotes: { take: 1 },
      variants: true,
    },
  })

  if (!work) {
    return { canPublish: false, checks: [] }
  }

  const checks: StandardCheck[] = []

  // ── 1. Images ──────────────────────────────────────────────
  const imageCount = work.media.filter((m) => m.kind === "PHOTO").length
  checks.push({
    id: "images",
    label: "Photographs",
    passed: imageCount >= 4,
    detail: `${imageCount} image${imageCount !== 1 ? "s" : ""} uploaded`,
    required: "≥4 images",
  })

  // ── 2. Materials ───────────────────────────────────────────
  const materialsWithOrigin = work.materials.filter((m) => m.origin)
  checks.push({
    id: "materials",
    label: "Materials with origin",
    passed: materialsWithOrigin.length >= 3,
    detail: `${materialsWithOrigin.length} of ${work.materials.length} materials have an origin`,
    required: "≥3 materials with origin",
  })

  // ── 3. Process hours ───────────────────────────────────────
  const hours = work.processNotes[0]?.hours
  checks.push({
    id: "hours",
    label: "Creation hours",
    passed: !!(hours && hours > 0),
    detail: hours ? `${hours} hour${hours !== 1 ? "s" : ""} recorded` : "No hours recorded",
    required: "Hours completed",
  })

  // ── 4. Lead time ───────────────────────────────────────────
  checks.push({
    id: "leadTime",
    label: "Lead time",
    passed: work.leadTimeDays > 0,
    detail: `${work.leadTimeDays} day${work.leadTimeDays !== 1 ? "s" : ""}`,
    required: "Lead time set",
  })

  // ── 5. Description length ──────────────────────────────────
  const descLength = (work.description || "").length
  checks.push({
    id: "description",
    label: "Story / description",
    passed: descLength >= 150,
    detail: `${descLength} characters (needs ${Math.max(0, 150 - descLength)} more)`,
    required: "≥150 characters",
  })

  // ── 6. Variant with price ──────────────────────────────────
  const hasVariant = work.variants.some((v) => v.priceMinor > 0)
  checks.push({
    id: "variant",
    label: "Priced variant",
    passed: hasVariant,
    detail: `${work.variants.length} variant${work.variants.length !== 1 ? "s" : ""}, ${work.variants.filter(v => v.priceMinor > 0).length} priced`,
    required: "At least 1 variant with a price",
  })

  const canPublish = checks.every((c) => c.passed)

  return { canPublish, checks }
}

/**
 * Check if an admin has overridden standards for this work.
 */
export async function hasAdminOverride(workId: string): Promise<{
  overridden: boolean
  reason?: string
}> {
  const override = await prisma.auditLog.findFirst({
    where: {
      action: "standards.override",
      targetType: "work",
      targetId: workId,
    },
    orderBy: { createdAt: "desc" },
  })

  return {
    overridden: !!override,
    reason: override?.justification || undefined,
  }
}
