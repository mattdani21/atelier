import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { Resend } from "resend"
import ResendProvider from "next-auth/providers/resend"
import { prisma } from "@/lib/prisma"
import authConfig from "@/lib/auth.config"

/**
 * Invite-gated magic-link provider (M2).
 *
 * The default Resend provider would happily email a magic link to any address.
 * We override sendVerificationRequest to refuse emails for users who have not
 * redeemed an invite (no user row, or still role GUEST). The redemption API
 * creates/upgrades the user first, so invited users pass through here.
 *
 * NOTE: this gate lives in auth.ts (Node runtime) on purpose — auth.config.ts
 * is imported by middleware (edge) and must stay prisma-free.
 */
const inviteGatedResend = ResendProvider({
  from: "atelier@mg.yourdomain.com",
  async sendVerificationRequest({ identifier, url, provider }) {
    const user = await prisma.user.findUnique({ where: { email: identifier } })
    if (!user || user.role === "GUEST") {
      throw new Error("INVITE_REQUIRED: this email has not been invited to Atelier.")
    }

    const client = new Resend(process.env.RESEND_API_KEY)
    const { error } = await client.emails.send({
      from: provider.from as string,
      to: identifier,
      subject: "Your sign-in link for Atelier",
      html:
        `<p>Welcome to Atelier.</p>` +
        `<p><a href="${url}">Sign in to Atelier</a> — this link expires shortly.</p>` +
        `<p>If you didn't request this, you can safely ignore this email.</p>`,
    })
    if (error) {
      throw new Error(`Failed to send sign-in email: ${error.message}`)
    }
  },
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/sign-in",
    error: "/auth/error",
  },
  ...authConfig,
  providers: [inviteGatedResend],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
        token.id = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = (token.role as typeof session.user.role) || "COLLECTOR"
        session.user.id = (token.id as string) || (token.sub as string) || ""
      }
      return session
    },
  },
})
