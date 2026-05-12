import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

/**
 * Health check endpoint for Cloud Run health gates and load balancer probes.
 * Returns 200 + DB ping success, or 503 if DB is unreachable.
 */
export async function GET() {
  try {
    // Verify DB connectivity
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    })
  } catch {
    return NextResponse.json(
      { status: "unhealthy", detail: "database unreachable" },
      { status: 503 }
    )
  }
}
