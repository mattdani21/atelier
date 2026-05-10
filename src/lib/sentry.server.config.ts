// Sentry server-side initialization
import * as Sentry from "@sentry/nextjs"

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  enabled: process.env.NODE_ENV === "production",
  // Structured logging: attach request context automatically
  autoSessionTracking: true,
  sendDefaultPii: false,
})
