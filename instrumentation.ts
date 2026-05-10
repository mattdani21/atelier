// Sentry instrumentation — auto-instruments Next.js routes, API handlers
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./src/lib/sentry.server.config")
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./src/lib/sentry.client.config")
  }
}
