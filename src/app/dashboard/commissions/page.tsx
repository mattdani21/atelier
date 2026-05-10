import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import Link from "next/link"

export const dynamic = "force-dynamic"

export default async function MakerCommissionsPage() {
  const session = await auth()
  const maker = await prisma.maker.findUnique({ where: { userId: session!.user.id } })
  if (!maker) return null

  const commissions = await prisma.commission.findMany({
    where: { makerId: maker.id },
    include: {
      collector: { select: { publicHandle: true } },
    },
    orderBy: { updatedAt: "desc" },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl">Commissions</h1>
        <Link href="/dashboard/settings"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors">
          {maker.acceptsCommissions ? "Accepting ✓" : "Not accepting — enable in Settings"}
        </Link>
      </div>

      {commissions.length === 0 ? (
        <div className="border border-border p-12 text-center">
          <p className="text-muted-foreground">No commission requests yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {commissions.map((c) => (
            <Link key={c.id} href={`/commissions/${c.id}`}
              className="block border border-border hover:border-foreground transition-colors p-5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-muted-foreground">
                    From {c.collector.publicHandle || "Anonymous"} · {new Date(c.createdAt).toLocaleDateString()}
                  </p>
                  <p className="text-sm mt-1 line-clamp-2">{c.brief.slice(0, 120)}</p>
                </div>
                <span className={`text-xs uppercase ${
                  ["ACCEPTED", "IN_PROGRESS", "DELIVERED"].includes(c.status) ? "text-foreground" : "text-muted-foreground"
                }`}>{c.status.replace(/_/g, " ")}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
