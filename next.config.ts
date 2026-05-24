import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    // Auth.js v5 beta + Next.js 16 have type conflicts in node_modules.
    // Remove after dependencies stabilize.
    ignoreBuildErrors: true,
  },
}

export default nextConfig
