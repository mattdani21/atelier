import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { DashboardNav } from "./nav"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/dashboard")
  }

  const maker = await prisma.maker.findUnique({
    where: { userId: session.user.id },
  })

  if (!maker) {
    redirect("/apply")
  }

  return (
    <div className="min-h-screen flex">
      <DashboardNav maker={maker as any} />
      <main className="flex-1 p-6 md:p-10 max-w-5xl">
        {children}
      </main>
    </div>
  )
}
