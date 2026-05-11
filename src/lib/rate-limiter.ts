/**
 * Postgres-backed token-bucket rate limiter — P2.1
 *
 * No Redis dependency. Uses a `rate_limit_buckets` table with atomic
 * UPDATE … RETURNING for concurrency-safe token consumption.
 *
 * Usage:
 *   const result = await rateLimit("conv:msg:user_abc123", { maxTokens: 30, refillRate: 30 })
 *   if (!result.allowed) { return 429 }
 */
import { prisma } from "@/lib/prisma"

interface RateLimitConfig {
  maxTokens: number        // Bucket capacity
  refillRate: number       // Tokens added per hour
}

interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: Date
  retryAfterSeconds: number
}

/**
 * Check and consume a token from a named bucket.
 * Bucket key should be scoped to user + action (e.g. "conv:msg:user_xyz").
 */
export async function rateLimit(
  key: string,
  config: RateLimitConfig,
): Promise<RateLimitResult> {
  const now = new Date()

  // Upsert the bucket row and atomically consume a token
  const bucket = await prisma.$queryRawUnsafe<Array<{
    tokens: number
    last_refill: Date
  }>>(
    `INSERT INTO rate_limit_buckets (key, tokens, last_refill, max_tokens, refill_rate)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (key) DO UPDATE SET
       tokens = CASE
         WHEN rate_limit_buckets.tokens <= 0 THEN rate_limit_buckets.tokens
         ELSE rate_limit_buckets.tokens - 1
       END,
       last_refill = CASE
         WHEN rate_limit_buckets.tokens <= 0 THEN rate_limit_buckets.last_refill
         ELSE $3
       END
     RETURNING tokens, last_refill`,
    key,
    config.maxTokens - 1, // Start with max-1 (we consume one now)
    now,
    config.maxTokens,
    config.refillRate,
  )

  const row = bucket[0]
  if (!row) {
    // Should never happen — fallback to allowed
    return { allowed: true, remaining: config.maxTokens - 1, resetAt: now, retryAfterSeconds: 0 }
  }

  const tokens = Number(row.tokens)
  const lastRefill = new Date(row.last_refill)

  // Calculate refill: tokens added since last refill
  const hoursElapsed = (now.getTime() - lastRefill.getTime()) / (1000 * 60 * 60)
  const refillTokens = Math.floor(hoursElapsed * config.refillRate)
  const currentTokens = Math.min(tokens + refillTokens, config.maxTokens)

  if (currentTokens <= 0) {
    // Calculate when next token will be available
    const timePerToken = (60 * 60) / config.refillRate // seconds per token
    const retryAfter = Math.ceil(timePerToken)

    return {
      allowed: false,
      remaining: 0,
      resetAt: new Date(now.getTime() + retryAfter * 1000),
      retryAfterSeconds: retryAfter,
    }
  }

  return {
    allowed: true,
    remaining: currentTokens,
    resetAt: new Date(now.getTime() + (60 * 60 * 1000)),
    retryAfterSeconds: 0,
  }
}

/**
 * Pre-configured rate limiters for different action types.
 */
export const RateLimiters = {
  /** Creating new conversations: 5 per hour per user */
  conversationCreate: (userId: string) =>
    rateLimit(`conv:create:${userId}`, { maxTokens: 5, refillRate: 5 }),

  /** Sending messages: 30 per hour per user */
  messageSend: (userId: string) =>
    rateLimit(`conv:msg:${userId}`, { maxTokens: 30, refillRate: 30 }),

  /** Submitting maker applications: 3 per day per user */
  applicationSubmit: (userId: string) =>
    rateLimit(`app:submit:${userId}`, { maxTokens: 3, refillRate: 0.125 }), // 3/day = 0.125/hour

  /** Generic: 100 requests per hour */
  generic: (userId: string) =>
    rateLimit(`generic:${userId}`, { maxTokens: 100, refillRate: 100 }),
}
