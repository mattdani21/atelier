import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"

export const dynamic = "force-dynamic"

export default async function AdminMakersPage() {
  const session = await auth()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    redirect("/sign-in")
  }

  const makers = await prisma.maker.findMany({
    where: { status: { not: "DECLINED" } },
    include: {
      verifications: true,
      _count: { select: { orderItems: true, works: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-5xl px-6 py-12">
        <h1 className="text-3xl mb-8">Maker Management</h1>
        <div className="space-y-4">
          {makers.map((maker) => (
            <div key={maker.id} className="border border-border p-5">
              <div className="flex justify-between items-start">
                <div>
                  <Link
                    href={`/makers/${maker.slug}`}
                    className="text-lg font-medium hover:text-accent transition-colors capitalize"
                  >
                    {maker.slug.replace(/-/g, " ")}
                  </Link>
                  <div className="flex gap-3 mt-1 text-sm text-muted-foreground">
                    <span className={`uppercase text-xs ${maker.status === "LIVE" ? "text-foreground" : ""}`}>
                      {maker.status.replace(/_/g, " ")}
                    </span>
                    <span>·</span>
                    <span>{maker.tier}</span>
                    <span>·</span>
                    <span>{maker._count.works} works</span>
                    <span>·</span>
                    <span>{maker._count.orderItems} orders</span>
                  </div>
                </div>

                <div className="flex gap-2 items-center">
                  {/* Fee */}
                  <form
                    action={async (formData: FormData) => {
                      "use server"
                      const feeBps = parseInt(formData.get("feeBps") as string)
                      const { prisma } = await import("@/lib/prisma")
                      await prisma.maker.update({ where: { id: maker.id }, data: { platformFeeBps: feeBps } })
                    }}
                    className="flex items-center gap-1"
                  >
                    <input name="feeBps" type="number" defaultValue={maker.platformFeeBps} min="0" max="5000"
                      className="w-14 border border-border bg-transparent px-1 py-1 text-xs text-right" />
                    <span className="text-xs text-muted-foreground">bps</span>
                    <button type="submit" className="border border-border px-1 py-1 text-xs hover:bg-surface-raised">Set</button>
                  </form>

                  {/* Tier controls */}
                  <form
                    action={async (formData: FormData) => {
                      "use server"
                      const tier = formData.get("tier") as string
                      const { setMakerTier } = await import("@/lib/tiers")
                      await setMakerTier(maker.id, tier as any, session.user.id)
                    }}
                    className="flex gap-1"
                  >
                    <select
                      name="tier"
                      defaultValue={maker.tier}
                      className="border border-border bg-transparent px-2 py-1 text-xs"
                    >
                      <option value="ADMITTED">Admitted</option>
                      <option value="ESTABLISHED">Established</option>
                      <option value="MASTER">Master</option>
                    </select>
                    <button type="submit" className="border border-border px-2 py-1 text-xs hover:bg-surface-raised">
                      Set
                    </button>
                  </form>
                </div>
              </div>

              {/* Verifications */}
              <div className="flex gap-2 mt-3">
                {(["IDENTITY", "WORKSHOP_VISIT", "MATERIALS_SOURCING", "SUSTAINABILITY"] as const).map((kind) => {
                  const v = maker.verifications.find((ver) => ver.kind === kind)
                  return (
                    <form
                      key={kind}
                      action={async () => {
                        "use server"
                        if (v) {
                          // Remove verification
                          const { prisma } = await import("@/lib/prisma")
                          await prisma.makerVerification.deleteMany({
                            where: { makerId: maker.id, kind },
                          })
                        } else {
                          // Add verification
                          const { prisma } = await import("@/lib/prisma")
                          await prisma.makerVerification.upsert({
                            where: { makerId_kind: { makerId: maker.id, kind } },
                            create: { makerId: maker.id, kind, verifiedAt: new Date() },
                            update: { verifiedAt: new Date() },
                          })
                        }
                      }}
                    >
                      <button
                        type="submit"
                        className={`text-xs border px-2 py-1 transition-colors ${
                          v?.verifiedAt
                            ? "border-foreground bg-foreground text-background"
                            : "border-border hover:border-foreground"
                        }`}
                      >
                        {v?.verifiedAt ? `✓ ${kind.replace(/_/g, " ").toLowerCase()}` : kind.replace(/_/g, " ").toLowerCase()}
                      </button>
                    </form>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
