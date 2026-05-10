import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { formatCurrency, formatLeadTime } from "@/lib/utils"

export const dynamic = "force-dynamic"

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ success?: string }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/sign-in")

  const { id } = await params
  const { success } = await searchParams
  const isNew = success === "true"

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          variant: {
            include: {
              work: {
                include: {
                  media: { orderBy: { position: "asc" }, take: 1 },
                  maker: { select: { slug: true, region: true } },
                },
              },
            },
          },
          maker: { select: { slug: true } },
        },
      },
    },
  })

  if (!order) return <NotFound />

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-3xl px-6 py-16">
        {isNew && (
          <div className="border border-border bg-surface-raised p-6 mb-10">
            <h2 className="text-xl mb-2">Order confirmed</h2>
            <p className="text-muted-foreground leading-relaxed">
              Thank you for your purchase. You&apos;ll receive an email confirmation
              shortly. The maker{order.items.length > 1 ? "s will" : " will"} begin
              work on your order.
            </p>
          </div>
        )}

        <h1 className="text-3xl mb-2">Order {order.id.slice(-8).toUpperCase()}</h1>
        <p className="text-muted-foreground mb-8">
          Placed {new Date(order.createdAt).toLocaleDateString()} ·{" "}
          <span className={`uppercase text-xs ${
            order.status === "CONFIRMED" || order.status === "SHIPPED" || order.status === "DELIVERED"
              ? "text-foreground"
              : "text-muted-foreground"
          }`}>
            {order.status.replace(/_/g, " ")}
          </span>
        </p>

        <div className="space-y-4 mb-8">
          {order.items.map((item) => (
            <div key={item.id} className="border border-border flex gap-4 p-4">
              <div className="w-16 h-16 bg-surface-raised border border-border flex-shrink-0 overflow-hidden">
                {item.variant?.work.media[0] && (
                  <img
                    src={item.variant.work.media[0].url}
                    alt={item.variant.work.title}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="flex-1">
                <p className="font-medium">{item.variant?.work.title || "Work"}</p>
                <p className="text-sm text-muted-foreground">
                  by {item.maker.slug.replace(/-/g, " ")} · {formatCurrency(item.priceMinor)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatLeadTime(item.leadTimeDays)}
                </p>
                {item.progressPhotos?.length > 0 && (
                  <div className="flex gap-2 mt-2">
                    {item.progressPhotos.map((url, i) => (
                      <div key={i} className="w-12 h-12 bg-surface-raised border border-border overflow-hidden">
                        <img src={url} alt={`Progress ${i + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-border pt-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Total</span>
            <span>{formatCurrency(order.totalMinor)}</span>
          </div>
        </div>

        <div className="mt-8">
          <Link href="/orders" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            ← All orders
          </Link>
        </div>
      </div>
    </main>
  )
}

function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl mb-2">Order not found</h1>
        <Link href="/orders" className="text-sm text-muted-foreground hover:text-foreground">View your orders</Link>
      </div>
    </main>
  )
}
