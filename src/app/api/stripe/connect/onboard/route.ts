import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { getStripe } from "@/lib/stripe"
import { logger } from "@/lib/logger"

export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })
  if (!maker || maker.status !== "ONBOARDING") {
    return NextResponse.json({ error: "Maker not in onboarding state" }, { status: 403 })
  }

  // Create or retrieve Stripe Connect account
  let accountId = maker.stripeAccountId

  if (!accountId) {
    const account = await getStripe().accounts.create({
      type: "standard",
      country: maker.shippingOrigin || "US",
      email: session.user.email!,
      metadata: { makerId: maker.id },
    })
    accountId = account.id

    await prisma.maker.update({
      where: { id: maker.id },
      data: { stripeAccountId: accountId },
    })
  }

  // Create account link for onboarding
  const accountLink = await getStripe().accountLinks.create({
    account: accountId,
    refresh_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings?stripe=refresh`,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings?stripe=complete`,
    type: "account_onboarding",
  })

  logger.info("Stripe Connect onboarding started", { makerId: maker.id })
  return NextResponse.json({ url: accountLink.url })
}
