import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import Link from "next/link"


export const dynamic = "force-dynamic"

export default async function DashboardHome() {
  const session = await auth()
  const maker = await prisma.maker.findUnique({
    where: { userId: session!.user.id },
    include: {
      works: { orderBy: { updatedAt: "desc" }, take: 5 },
      _count: { select: { works: true } },
    },
  })

  if (!maker) return null

  const needsSetup = maker.status === "ONBOARDING"

  return (
    <div>
      <h1 className="text-3xl mb-1">
        Welcome{maker.status === "LIVE" ? " back" : ""}, {session?.user?.name || "Maker"}
      </h1>
      <p className="text-muted-foreground mb-10">
        {maker.status === "SUBMITTED" && "Your application is under review."}
        {maker.status === "IN_REVIEW" && "Your application is being reviewed."}
        {maker.status === "ONBOARDING" && "Complete your profile to go live."}
        {maker.status === "LIVE" && "Your atelier is live."}
        {maker.status === "DECLINED" && "Your application was not accepted this time."}
      </p>

      {needsSetup && (
        <div className="border border-border p-6 mb-8">
          <h2 className="text-lg font-medium mb-2">Finish setting up</h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <SetupItem done={!!maker.bio} href="/dashboard/profile" label="Write your bio and story" />
            <SetupItem done={!!maker.portraitUrl} href="/dashboard/profile" label="Upload a portrait" />
            <SetupItem done={maker.stripeOnboarded} href="/dashboard/settings" label="Set up payments (Stripe)" />
            <SetupItem done={maker.works.length > 0} href="/dashboard/works" label="Add your first work" />
          </ul>
        </div>
      )}

      {maker.status === "LIVE" && (
        <>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium">Recent works</h2>
            <Link
              href="/dashboard/works/new"
              className="border border-foreground px-4 py-2 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors"
            >
              New work
            </Link>
          </div>

          {maker.works.length === 0 ? (
            <div className="border border-border p-12 text-center">
              <p className="text-muted-foreground mb-4">No works yet.</p>
              <Link
                href="/dashboard/works/new"
                className="border border-foreground px-4 py-2 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors inline-block"
              >
                Create your first work
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {maker.works.map((work) => (
                <div key={work.id} className="border border-border px-5 py-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium">{work.title}</p>
                    <p className="text-xs text-muted-foreground uppercase">
                      {work.status} · {work.editionKind.replace(/_/g, " ")}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/works/${work.slug}`}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Edit →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <div className="mt-10 pt-6 border-t border-border">
        <p className="text-xs text-muted-foreground mb-2">Your public profile</p>
        <Link
          href={`/makers/${maker.slug}`}
          className="text-sm hover:text-foreground transition-colors"
        >
          /makers/{maker.slug} →
        </Link>
      </div>
    </div>
  )
}

function SetupItem({ done, href, label }: { done: boolean; href: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className={done ? "text-foreground" : "text-muted-foreground/50"}>
        {done ? "✓" : "○"}
      </span>
      {done ? (
        <span>{label}</span>
      ) : (
        <Link href={href} className="hover:text-foreground transition-colors">
          {label} →
        </Link>
      )}
    </li>
  )
}
