import { prisma } from "@/lib/prisma"
import { InvitesConsole } from "./invites-console"

export const dynamic = "force-dynamic"

export default async function AdminInvitesPage() {
  const invites = await prisma.inviteCode.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { _count: { select: { redemptions: true } } },
  })

  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl mb-1">Invite Codes</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Issue access codes. Redeemed codes grant the invited role at sign-in
          — no one can register without one.
        </p>

        <InvitesConsole />

        <div className="mt-8 border border-border rounded-lg p-5">
          <h3 className="text-sm font-medium mb-4">Issued codes</h3>
          {invites.length === 0 ? (
            <p className="text-sm text-muted-foreground">No invite codes issued yet.</p>
          ) : (
            <div className="space-y-2">
              {invites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex items-center justify-between border border-border rounded-md px-4 py-3 text-sm"
                >
                  <div>
                    <code className="font-mono text-sm">{invite.code}</code>
                    <span className="ml-3 text-muted-foreground text-xs">
                      {invite.role}
                    </span>
                    {invite.expiresAt && (
                      <span className="ml-2 text-muted-foreground text-xs">
                        expires {invite.expiresAt.toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <span className="text-muted-foreground text-xs">
                    {invite.usedCount}/{invite.maxUses} used
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
