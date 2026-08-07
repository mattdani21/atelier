/**
 * DB helpers for E2E specs.
 *
 * The generated Prisma client is ESM-only and cannot be imported from
 * Playwright's CJS transform (see seed.ts — it runs under tsx instead).
 * Specs invoke this script via `npx tsx` and read JSON from stdout.
 */
import { PrismaClient } from "../../src/generated/prisma/client"

const p = new PrismaClient()

async function main() {
  const [fn, ...args] = process.argv.slice(2)
  const out: Record<string, unknown> = {}

  if (fn === "getUserRole") {
    const u = await p.user.findUnique({ where: { email: args[0] } })
    out.role = u?.role ?? null
  } else if (fn === "getInvite") {
    const i = await p.inviteCode.findUnique({ where: { id: args[0] } })
    out.usedCount = i?.usedCount ?? null
    out.expiresAt = i?.expiresAt?.toISOString() ?? null
  } else if (fn === "getRedemption") {
    const r = await p.inviteRedemption.findFirst({ where: { inviteId: args[0] } })
    out.email = r?.email ?? null
  } else if (fn === "expireInvite") {
    await p.inviteCode.update({
      where: { id: args[0] },
      data: { expiresAt: new Date(Date.now() - 1000) },
    })
    out.ok = true
  } else {
    throw new Error(`unknown fn: ${fn}`)
  }

  console.log(JSON.stringify(out))
  await p.$disconnect()
}

main()
  .catch(async (e) => {
    console.error(e)
    await p.$disconnect()
    process.exit(1)
  })
