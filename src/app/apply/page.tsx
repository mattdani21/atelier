import { ApplyForm } from "./apply-form"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"


export const dynamic = "force-dynamic"

export const metadata = {
  title: "Apply to Sell",
  description: "Apply to become a maker on Atelier — a curated marketplace for craftspeople.",
}

export default async function ApplyPage() {
  const session = await auth()

  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/apply")
  }

  // Check existing application
  const maker = await prisma.maker.findUnique({
    where: { userId: session.user.id },
    include: { application: true },
  })

  if (maker?.status === "LIVE") {
    redirect("/dashboard")
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-2xl px-6 py-16 md:py-24">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl mb-4">Apply to Sell</h1>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-lg">
            Atelier is a curated marketplace for craftspeople who want their work
            to be seen as it deserves — editorial, considered, premium. Tell us
            about your craft.
          </p>
        </div>

        <ApplyForm
          existingStatus={maker?.status ?? null}
          application={maker?.application ? {
            status: maker.application.status,
            submittedAt: maker.application.createdAt.toISOString(),
          } : null}
        />
      </div>
    </main>
  )
}
