import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { formatCurrency } from "@/lib/utils"

export const dynamic = "force-dynamic"

export default async function OrdersPage() {
  const session = await auth()
  if (!session?.user) redirect("/sign-in")

  const collector = await prisma.collector.findUnique({
    where: { userId: session.user.id },
  })

  if (!collector) {
    return (
      <main className="min-h-screen">
        <div className="mx-auto max-w-3xl px-6 py-16">
          <h1 className="text-4xl mb-8">Orders</h1>
          <div className="border border-border p-12 text-center">
            <p className="text-lg text-muted-foreground">No orders yet.</p>
          </div>
        </div>
      </main>
    )
  }

  const orders = await prisma.order.findMany({
    where: { collectorId: collector.id },
    include: {
      items: {
        include: {
          variant: {
            include: {
              work: {
                include: {
                  media: { orderBy: { position: "asc" }, take: 1 },
                  maker: { select: { slug: true } },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl mb-8">Orders</h1>

        {orders.length === 0 ? (
          <div className="border border-border p-12 text-center">
            <p className="text-lg text-muted-foreground mb-4">No orders yet.</p>
            <Link href="/makers" className="border border-foreground px-5 py-2.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors inline-block">
              Browse makers
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block border border-border hover:border-foreground transition-colors p-5"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <span className="text-xs text-muted-foreground uppercase">
                      {order.id.slice(-8).toUpperCase()}
                    </span>
                    <span className={`ml-3 text-xs uppercase ${
                      order.status === "CONFIRMED" || order.status === "SHIPPED" || order.status === "DELIVERED"
                        ? "text-foreground"
                        : "text-muted-foreground"
                    }`}>
                      {order.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <span className="text-sm">{formatCurrency(order.totalMinor)}</span>
                </div>
                <div className="flex gap-2">
                  {order.items.slice(0, 3).map((item) => (
                    <div key={item.id} className="w-12 h-12 bg-surface-raised border border-border overflow-hidden">
                      {item.variant?.work.media[0] && (
                        <img
                          src={item.variant.work.media[0].url}
                          alt={item.variant.work.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                  ))}
                  {order.items.length > 3 && (
                    <div className="w-12 h-12 bg-surface-raised border border-border flex items-center justify-center text-xs text-muted-foreground">
                      +{order.items.length - 3}
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {new Date(order.createdAt).toLocaleDateString()} · {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
