/**
 * Upload endpoint.
 *
 * GET: returns a signed upload URL for direct-to-storage uploads.
 * POST: handles local multipart upload (development mode only).
 */

import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { generateUploadUrl } from "@/lib/storage"
import { logger } from "@/lib/logger"
import { writeFile, mkdir } from "fs/promises"
import { join } from "path"

// GET — generate a signed upload URL
export async function GET(req: Request) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const target = searchParams.get("target") || "work-media"
  const fileName = searchParams.get("fileName") || "image.jpg"
  const contentType = searchParams.get("contentType") || "image/jpeg"

  const signed = await generateUploadUrl(
    target as any,
    fileName,
    contentType
  )

  return NextResponse.json(signed)
}

// POST — handle local upload (multipart form)
export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const formData = await req.formData()
    const file = formData.get("file") as File | null
    const target = formData.get("target") as string
    const key = formData.get("key") as string

    if (!file || !target || !key) {
      return NextResponse.json({ error: "Missing file, target, or key" }, { status: 400 })
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 413 })
    }

    // Validate content type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/avif", "video/mp4"]
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 415 })
    }

    // Write to public/uploads/
    const fullPath = join(process.cwd(), "public", key)
    const dir = fullPath.substring(0, fullPath.lastIndexOf("/"))
    await mkdir(dir, { recursive: true })

    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(fullPath, buffer)

    const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/${key}`

    logger.info("Local upload complete", {
      target,
      key,
      size: file.size,
      userId: session.user.id,
    })

    return NextResponse.json({ url: publicUrl, key, size: file.size })
  } catch (e) {
    logger.error("Upload failed", { error: String(e) })
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }
}
