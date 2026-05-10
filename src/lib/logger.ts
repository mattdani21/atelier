// Structured logging wrapper — JSON to stdout (Cloud Logging picks up)
// Extend with Sentry breadcrumbs for business events

const isProduction = process.env.NODE_ENV === "production"

type LogLevel = "info" | "warn" | "error" | "debug"

interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  [key: string]: unknown
}

function log(level: LogLevel, message: string, meta?: Record<string, unknown>) {
  const entry: LogEntry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...meta,
  }

  if (isProduction) {
    // Structured JSON to stdout — Cloud Logging parses automatically
    process.stdout.write(JSON.stringify(entry) + "\n")
  } else {
    // Human-readable in development
    const prefix = {
      info: "ℹ",
      warn: "⚠",
      error: "✖",
      debug: "→",
    }[level]
    console.log(`${prefix} ${message}`, meta ? JSON.stringify(meta) : "")
  }
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => log("info", message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => log("warn", message, meta),
  error: (message: string, meta?: Record<string, unknown>) => log("error", message, meta),
  debug: (message: string, meta?: Record<string, unknown>) => log("debug", message, meta),
}

// Business event logger — metrics you can count
export function businessEvent(
  event: string,
  properties?: Record<string, unknown>
) {
  log("info", event, { event_type: "business", ...properties })
  // Sentry breadcrumb for error correlation
  if (isProduction) {
    try {
      const Sentry = require("@sentry/nextjs")
      Sentry.addBreadcrumb({
        category: "business",
        message: event,
        data: properties,
        level: "info",
      })
    } catch {
      // Sentry may not be initialized; noop
    }
  }
}
