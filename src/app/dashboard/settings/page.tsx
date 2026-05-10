import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { StripeConnectButton } from "./stripe-connect-button"


export const dynamic = "force-dynamic"

export default async function DashboardSettingsPage() {
  const session = await auth()
  const maker = await prisma.maker.findUnique({
    where: { userId: session!.user.id },
  })

  if (!maker) return null

  return (
    <div>
      <h1 className="text-3xl mb-8">Settings</h1>

      <div className="space-y-8 max-w-xl">
        {/* Stripe Connect */}
        <section className="border border-border p-6">
          <h2 className="text-lg font-medium mb-2">Payments</h2>
          <p className="text-sm text-muted-foreground mb-4">
            {maker.stripeOnboarded
              ? "Your Stripe account is connected. You can receive payouts for your sales."
              : "Set up Stripe Connect to receive payments when collectors purchase your work."}
          </p>
          <StripeConnectButton
            onboarded={maker.stripeOnboarded}
            makerSlug={maker.slug}
          />
        </section>

        {/* Danger zone */}
        <section className="border border-border p-6">
          <h2 className="text-lg font-medium mb-2 text-destructive">Danger zone</h2>
          <p className="text-sm text-muted-foreground mb-4">
            These actions are irreversible.
          </p>
          <button
            disabled
            className="border border-destructive px-4 py-2 text-sm text-destructive opacity-50 cursor-not-allowed"
          >
            Delete account (coming soon)
          </button>
        </section>
      </div>
    </div>
  )
}
