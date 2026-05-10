import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { TestimonialQueue } from "./testimonial-queue"

export const dynamic = "force-dynamic"

export default async function AdminTestimonialsPage() {
  const session = await auth()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    redirect("/sign-in")
  }

  const testimonials = await prisma.testimonial.findMany({
    where: { moderated: false },
    include: {
      maker: { select: { slug: true } },
      collector: { select: { publicHandle: true } },
    },
    orderBy: { createdAt: "asc" },
  })

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-3xl mb-2">Testimonial Moderation</h1>
        <p className="text-muted-foreground mb-8">
          {testimonials.length} pending review
        </p>
        <TestimonialQueue testimonials={testimonials as any} />
      </div>
    </main>
  )
}
