/**
 * Image moderation pipeline — P2.3
 *
 * Runs uploaded images through content safety checks before they're
 * made publicly visible. Supports Google Cloud Vision SafeSearch when
 * credentials are configured; falls back to no-op in dev.
 *
 * Policy: flag for admin review on positive hit, never auto-delete.
 */
import { logger } from "@/lib/logger"

export type ModerationResult = "clean" | "flagged" | "error"

interface SafeSearchAnnotation {
  adult: "UNKNOWN" | "VERY_UNLIKELY" | "UNLIKELY" | "POSSIBLE" | "LIKELY" | "VERY_LIKELY"
  violence: "UNKNOWN" | "VERY_UNLIKELY" | "UNLIKELY" | "POSSIBLE" | "LIKELY" | "VERY_LIKELY"
  racy: "UNKNOWN" | "VERY_UNLIKELY" | "UNLIKELY" | "POSSIBLE" | "LIKELY" | "VERY_LIKELY"
  medical: "UNKNOWN" | "VERY_UNLIKELY" | "UNLIKELY" | "POSSIBLE" | "LIKELY" | "VERY_LIKELY"
}

/**
 * Moderate an image URL through SafeSearch.
 * Returns "clean" if safe, "flagged" if review needed, "error" if API failed.
 *
 * When GOOGLE_APPLICATION_CREDENTIALS is not set, skips moderation
 * and returns "clean" — this is dev mode.
 */
export async function moderateImage(imageUrl: string): Promise<{
  result: ModerationResult
  flags?: string[]
}> {
  const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS

  if (!credentialsPath) {
    logger.debug("Image moderation skipped — no Google credentials configured", { imageUrl })
    return { result: "clean" }
  }

  try {
    // Dynamic import to avoid requiring @google-cloud/vision in dev
    const vision = await import("@google-cloud/vision")
    const client = new vision.ImageAnnotatorClient()

    const [result] = await client.safeSearchDetection(imageUrl)
    const safeSearch = result.safeSearchAnnotation as SafeSearchAnnotation | null

    if (!safeSearch) {
      logger.warn("SafeSearch returned no annotation", { imageUrl })
      return { result: "clean" }
    }

    // Flag if any category is LIKELY or VERY_LIKELY
    const flags: string[] = []
    const categories: Array<keyof SafeSearchAnnotation> = ["adult", "violence", "racy", "medical"]

    for (const cat of categories) {
      const value = safeSearch[cat]
      if (value === "LIKELY" || value === "VERY_LIKELY") {
        flags.push(cat)
      }
    }

    if (flags.length > 0) {
      logger.info("Image flagged by SafeSearch", {
        imageUrl,
        flags,
        safeSearch,
      })
      return { result: "flagged", flags }
    }

    return { result: "clean" }
  } catch (err: any) {
    logger.error("Image moderation error", { imageUrl, error: err.message })
    // On error, allow the upload but flag for manual review
    return { result: "error" }
  }
}
