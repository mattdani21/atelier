/**
 * Type stubs for optional production dependencies.
 *
 * @google-cloud/storage and @google-cloud/vision are only installed
 * in production. In dev these modules don't exist and their usage is
 * guarded by try/catch with dynamic import(). These stubs silence
 * the "cannot find module" tsc errors.
 *
 * Remove when tsconfig "skipLibCheck: true" covers these or when
 * the optional peer deps are consistently installed in all envs.
 */
declare module "@google-cloud/storage" {
  export class Storage {
    constructor(opts?: { keyFilename?: string; projectId?: string })
    bucket(name: string): Bucket
  }
  export class Bucket {
    file(name: string): File
  }
  export class File {
    getSignedUrl(opts: {
      version: "v4"
      action: "write" | "read"
      expires: number
      contentType?: string
    }): Promise<[string]>
    save(buffer: Buffer, opts?: { contentType?: string }): Promise<void>
    exists(): Promise<[boolean]>
  }
}

declare module "@google-cloud/vision" {
  export class ImageAnnotatorClient {
    constructor(opts?: { keyFilename?: string })
    safeSearchDetection(imageUrl: string): Promise<
      [
        {
          safeSearchAnnotation?: {
            adult: string
            violence: string
            racy: string
            medical: string
          } | null
        }
      ]
    >
  }
}
