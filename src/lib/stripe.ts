import Stripe from "stripe"

let _stripe: Stripe | null = null

/**
 * Lazily-constructed Stripe client.
 *
 * Module-scope `new Stripe()` throws when STRIPE_SECRET_KEY is unset, and
 * Next.js collects page data by importing route modules during `npm run
 * build` — so the eager pattern broke every build (local + CI + Docker image
 * builds in the deploy workflows). Construct on first use instead; requests
 * without a key still fail fast with a clear error.
 */
export function getStripe(): Stripe {
  if (!_stripe) {
    const key = process.env.STRIPE_SECRET_KEY
    if (!key) {
      throw new Error("STRIPE_SECRET_KEY is not set")
    }
    _stripe = new Stripe(key, { apiVersion: "2025-04-30.basil" as any })
  }
  return _stripe
}
