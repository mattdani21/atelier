/**
 * Storage abstraction for image uploads.
 *
 * GCS mode (production): generates signed URLs for direct-to-bucket uploads.
 * Local mode (development): stores files on disk under public/uploads/.
 *
 * Set STORAGE_PROVIDER=gcs and GCS_BUCKET=<name> to enable GCS.
 */

import { randomUUID } from "crypto"
import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { logger } from "@/lib/logger"

type UploadTarget = "maker-portrait" | "workshop-photo" | "work-media" | "application-sample" | "certificate"

interface SignedUpload {
  uploadUrl: string        // URL to PUT the file to
  publicUrl: string        // Final URL after upload
  fields?: Record<string, string>  // Additional form fields (for POST uploads)
  expiresAt: string        // ISO timestamp
}

/**
 * Generate a signed upload URL for direct-to-storage uploads.
 * In GCS mode, returns a signed PUT URL. In local mode, returns
 * a direct upload endpoint.
 */
export async function generateUploadUrl(
  target: UploadTarget,
  fileName: string,
  contentType: string
): Promise<SignedUpload> {
  const provider = process.env.STORAGE_PROVIDER || "local"

  if (provider === "gcs") {
    return generateGcsUploadUrl(target, fileName, contentType)
  }

  return generateLocalUploadUrl(target, fileName, contentType)
}

/**
 * Verify that an upload completed successfully and return its public URL.
 * In GCS mode, checks object existence. In local mode, assumes the file
 * was written by the upload handler.
 */
export async function verifyUpload(
  target: UploadTarget,
  publicUrl: string
): Promise<boolean> {
  // For local storage, the file was written by the upload handler
  // and the URL points to it directly.
  const provider = process.env.STORAGE_PROVIDER || "local"

  if (provider === "gcs") {
    return verifyGcsUpload(publicUrl)
  }

  // Local: file should exist in public/uploads/
  try {
    const path = publicUrl.replace(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000", "")
    const { stat } = await import("fs/promises")
    await stat(join(process.cwd(), "public", path))
    return true
  } catch {
    return false
  }
}

// ─── Local implementation ───

async function generateLocalUploadUrl(
  target: UploadTarget,
  fileName: string,
  contentType: string
): Promise<SignedUpload> {
  const id = randomUUID()
  const ext = fileName.split(".").pop() || "jpg"
  const key = `uploads/${target}/${id}.${ext}`
  const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/${key}`
  const uploadUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/upload`

  logger.debug("Generated local upload URL", { target, key })

  return {
    uploadUrl,  // POST to this endpoint with multipart form
    publicUrl,
    fields: {
      target,
      key,
      fileName,
      contentType,
    },
    expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // 10 min
  }
}

// ─── GCS implementation (stub — requires @google-cloud/storage) ───

async function generateGcsUploadUrl(
  target: UploadTarget,
  fileName: string,
  contentType: string
): Promise<SignedUpload> {
  // Requires @google-cloud/storage to be installed
  try {
    const { Storage } = await import("@google-cloud/storage")
    const storage = new Storage()

    const bucketName = process.env.GCS_BUCKET!
    const bucket = storage.bucket(bucketName)

    const id = randomUUID()
    const ext = fileName.split(".").pop() || "jpg"
    const key = `${target}/${id}.${ext}`

    const [url] = await bucket.file(key).getSignedUrl({
      version: "v4",
      action: "write",
      expires: Date.now() + 10 * 60 * 1000, // 10 min
      contentType,
    })

    const publicUrl = `https://storage.googleapis.com/${bucketName}/${key}`

    logger.info("Generated GCS signed URL", { bucket: bucketName, key })

    return {
      uploadUrl: url,
      publicUrl,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    }
  } catch (e) {
    // Fall back to local if GCS isn't configured
    logger.warn("GCS not available, falling back to local storage", { error: String(e) })
    return generateLocalUploadUrl(target, fileName, contentType)
  }
}

async function verifyGcsUpload(publicUrl: string): Promise<boolean> {
  try {
    const { Storage } = await import("@google-cloud/storage")
    const storage = new Storage()
    const bucketName = process.env.GCS_BUCKET!

    // Extract key from URL
    const key = publicUrl.replace(`https://storage.googleapis.com/${bucketName}/`, "")

    const [exists] = await storage.bucket(bucketName).file(key).exists()
    return exists
  } catch {
    return false
  }
}

// ─── Direct buffer upload ────────────────────────────────────

/**
 * Upload a buffer directly to storage (used for server-generated files
 * like provenance certificate PDFs). Returns the public URL.
 *
 * In local mode, writes to public/uploads/. In GCS mode, uploads to bucket.
 */
export async function uploadBuffer(
  target: UploadTarget,
  buffer: Buffer,
  fileName: string,
  contentType: string,
): Promise<string> {
  const provider = process.env.STORAGE_PROVIDER || "local"

  if (provider === "gcs") {
    return uploadBufferToGcs(target, buffer, fileName, contentType)
  }

  return uploadBufferLocal(target, buffer, fileName)
}

async function uploadBufferLocal(
  target: UploadTarget,
  buffer: Buffer,
  fileName: string,
): Promise<string> {
  const dir = join(process.cwd(), "public", "uploads", target)
  await mkdir(dir, { recursive: true })
  const filePath = join(dir, fileName)
  await writeFile(filePath, buffer)

  const key = `uploads/${target}/${fileName}`
  const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/${key}`
  logger.info("Buffer uploaded (local)", { target, fileName, size: buffer.length })
  return publicUrl
}

async function uploadBufferToGcs(
  target: UploadTarget,
  buffer: Buffer,
  fileName: string,
  contentType: string,
): Promise<string> {
  try {
    const { Storage } = await import("@google-cloud/storage")
    const storage = new Storage()
    const bucketName = process.env.GCS_BUCKET!
    const bucket = storage.bucket(bucketName)
    const key = `${target}/${fileName}`

    await bucket.file(key).save(buffer, { contentType })

    const publicUrl = `https://storage.googleapis.com/${bucketName}/${key}`
    logger.info("Buffer uploaded (GCS)", { target, fileName, size: buffer.length })
    return publicUrl
  } catch {
    logger.warn("GCS upload failed, falling back to local", { target, fileName })
    return uploadBufferLocal(target, buffer, fileName)
  }
}
