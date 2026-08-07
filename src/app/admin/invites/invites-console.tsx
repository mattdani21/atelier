"use client"

import { useState } from "react"

interface IssuedInvite {
  id: string
  code: string
  role: string
  maxUses: number
  usedCount: number
  expiresAt: string | null
}

export function InvitesConsole() {
  const [role, setRole] = useState("COLLECTOR")
  const [maxUses, setMaxUses] = useState(1)
  const [expiresInDays, setExpiresInDays] = useState("")
  const [count, setCount] = useState(1)
  const [issuing, setIssuing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [issued, setIssued] = useState<IssuedInvite[]>([])
  const [copied, setCopied] = useState<string | null>(null)

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault()
    setIssuing(true)
    setError(null)
    setIssued([])

    try {
      const res = await fetch("/api/admin/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          maxUses: Number(maxUses),
          expiresInDays: expiresInDays ? Number(expiresInDays) : undefined,
          count: Number(count),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Failed to issue invites")
        return
      }
      setIssued(data.invites)
    } catch {
      setError("Failed to issue invites")
    } finally {
      setIssuing(false)
    }
  }

  async function copyCode(code: string) {
    await navigator.clipboard.writeText(code)
    setCopied(code)
    setTimeout(() => setCopied(null), 1500)
  }

  return (
    <div className="border border-border rounded-lg p-5">
      <h3 className="text-sm font-medium mb-4">Issue new codes</h3>

      <form onSubmit={handleIssue} className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-muted-foreground">
          Role
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="mt-1 block w-full border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground"
          >
            <option value="COLLECTOR">COLLECTOR</option>
            <option value="MAKER">MAKER</option>
            <option value="CURATOR">CURATOR</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </label>

        <label className="text-xs text-muted-foreground">
          Uses per code
          <input
            type="number"
            min={1}
            max={1000}
            value={maxUses}
            onChange={(e) => setMaxUses(Number(e.target.value))}
            className="mt-1 block w-24 border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground"
          />
        </label>

        <label className="text-xs text-muted-foreground">
          Expires in days (blank = never)
          <input
            type="number"
            min={1}
            max={365}
            value={expiresInDays}
            onChange={(e) => setExpiresInDays(e.target.value)}
            placeholder="—"
            className="mt-1 block w-24 border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground"
          />
        </label>

        <label className="text-xs text-muted-foreground">
          Count
          <input
            type="number"
            min={1}
            max={50}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="mt-1 block w-20 border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground"
          />
        </label>

        <button
          type="submit"
          disabled={issuing}
          className="border border-foreground px-4 py-2 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50"
        >
          {issuing ? "Issuing…" : "Issue codes"}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

      {issued.length > 0 && (
        <div className="mt-5 border border-border rounded-md p-4">
          <p className="text-xs text-muted-foreground mb-3">
            Share these codes with your invitees:
          </p>
          <div className="space-y-2">
            {issued.map((invite) => (
              <div key={invite.id} className="flex items-center justify-between">
                <code className="font-mono text-sm">{invite.code}</code>
                <button
                  type="button"
                  onClick={() => copyCode(invite.code)}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {copied === invite.code ? "Copied ✓" : "Copy"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
