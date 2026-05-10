import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { CartClient } from "./cart-client"

export const dynamic = "force-dynamic"

export default async function CartPage() {
  const session = await auth()
  if (!session?.user) redirect("/sign-in?callbackUrl=/cart")

  const collector = await prisma.collector.findUnique({
    where: { userId: session.user.id },
    include: {
      cart: {
        include: {
          items: {
            include: {
              variant: {
                include: {
                  work: {
                    include: {
                      maker: { select: { slug: true } },
                      media: { orderBy: { position: "asc" }, take: 1 },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  })

  const items = collector?.cart?.items || []

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl mb-8">Cart</h1>
        <CartClient items={items as any} />
      </div>
    </main>
  )
}
