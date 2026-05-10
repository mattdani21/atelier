"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

interface Commission {
  id: string; brief: string; status: string; budgetBand?: string
  totalMinor?: number; currency: string; referenceUrls: string[]
  milestones?: any[]; createdAt: string
  maker: { id: string; slug: string }
  collector: { publicHandle?: string; userId: string }
}

interface Conversation {
  id: string; messages: { id: string; senderId: string; body: string; createdAt: string }[]
}

export function CommissionDetail({
  commission, isMaker, conversation, userId,
}: {
  commission: Commission; isMaker: boolean; conversation: Conversation | null; userId: string
}) {
  const router = useRouter()
  const [acting, setActing] = useState(false)
  const [msgBody, setMsgBody] = useState("")
  const [messages, setMessages] = useState(conversation?.messages || [])
  const [convId, setConvId] = useState(conversation?.id || null)
  const [milestones, setMilestones] = useState(commission.milestones || [])
  const [proposal, setProposal] = useState({ total: "", milestonesText: "" })
  const [paying, setPaying] = useState<number | null>(null)

  async function makerAction(action: string) {
    setActing(true)
    let body: any = { action }

    if (action === "propose") {
      const ms = proposal.milestonesText.split("\n").filter(Boolean).map((line, i) => {
        const [desc, amount] = line.split("|").map((s) => s.trim())
        return { description: desc, amountMinor: Math.round(parseFloat(amount || "0") * 100) }
      })
      if (!ms.length || ms.some((m: any) => !m.description || !m.amountMinor)) {
        alert("Each milestone needs: description | amount (e.g. 'Design phase | 200')")
        setActing(false)
        return
      }
      body = {
        ...body,
        totalMinor: ms.reduce((sum: number, m: any) => sum + m.amountMinor, 0),
        milestones: ms,
      }
    }

    await fetch(`/api/commissions/${commission.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    setActing(false)
    router.refresh()
  }

  async function payMilestone(index: number) {
    setPaying(index)
    const res = await fetch(`/api/commissions/${commission.id}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ milestoneIndex: index }),
    })
    const data = await res.json()
    if (data.url) window.location.href = data.url
    setPaying(null)
  }

  async function sendMessage() {
    if (!msgBody.trim()) return

    if (!convId) {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scopeKind: "COMMISSION", scopeId: commission.id, message: msgBody }),
      })
      const data = await res.json()
      setConvId(data.conversation.id)
      setMessages(data.conversation.messages || [])
    } else {
      const res = await fetch(`/api/conversations/${convId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: msgBody }),
      })
      const data = await res.json()
      if (data.message) setMessages([...messages, data.message])
    }
    setMsgBody("")
  }

  return (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <h1 className="text-3xl mb-2">Commission</h1>
        <div className="flex gap-3 text-sm">
          <span className="text-muted-foreground">
            {isMaker
              ? `From ${commission.collector.publicHandle || "Anonymous"}`
              : `With ${commission.maker.slug.replace(/-/g, " ")}`}
          </span>
          <span className={`uppercase text-xs ${["ACCEPTED", "IN_PROGRESS", "DELIVERED"].includes(commission.status) ? "text-foreground" : "text-muted-foreground"}`}>
            {commission.status.replace(/_/g, " ")}
          </span>
        </div>
      </div>

      {/* Brief */}
      <div className="border border-border p-6">
        <h2 className="text-sm uppercase tracking-wider text-muted-foreground mb-3">Brief</h2>
        <p className="leading-relaxed whitespace-pre-wrap">{commission.brief}</p>
        {commission.budgetBand && (
          <p className="text-sm text-muted-foreground mt-2">Budget: {commission.budgetBand}</p>
        )}
        {commission.referenceUrls?.length > 0 && (
          <div className="flex gap-2 mt-3">
            {commission.referenceUrls.map((url, i) => (
              <div key={i} className="w-16 h-16 bg-surface-raised border border-border overflow-hidden">
                <img src={url} alt={`Reference ${i + 1}`} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Milestones */}
      {milestones.length > 0 && (
        <div className="border border-border p-6">
          <h2 className="text-sm uppercase tracking-wider text-muted-foreground mb-3">
            Milestones · ${((commission.totalMinor || 0) / 100).toFixed(0)} total
          </h2>
          <div className="space-y-3">
            {milestones.map((m: any, i: number) => (
              <div key={i} className="flex items-center justify-between border border-border px-4 py-3 text-sm">
                <div>
                  <span className="font-medium">{i + 1}. {m.description}</span>
                  <span className="ml-2 text-muted-foreground">${(m.amountMinor / 100).toFixed(0)}</span>
                </div>
                {!isMaker && m.status !== "paid" && commission.status === "ACCEPTED" && (
                  <button onClick={() => payMilestone(i)} disabled={paying === i}
                    className="border border-foreground px-3 py-1.5 text-xs uppercase hover:bg-foreground hover:text-background disabled:opacity-50">
                    {paying === i ? "…" : "Pay"}
                  </button>
                )}
                {m.status === "paid" && <span className="text-xs uppercase text-foreground">Paid ✓</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Maker actions */}
      {isMaker && (
        <div className="border border-border p-6 space-y-4">
          <h2 className="text-sm uppercase tracking-wider text-muted-foreground">Actions</h2>

          {commission.status === "SUBMITTED" && (
            <>
              <p className="text-sm text-muted-foreground">Propose terms with milestones. One per line: description | amount</p>
              <textarea
                value={proposal.milestonesText}
                onChange={(e) => setProposal({ ...proposal, milestonesText: e.target.value })}
                placeholder={"Design phase | 200\nMaterials | 500\nConstruction | 800"}
                rows={5}
                className="w-full border border-border bg-transparent px-4 py-3 text-sm font-mono focus:outline-none focus:border-foreground resize-y" />
              <div className="flex gap-3">
                <button onClick={() => makerAction("propose")} disabled={acting}
                  className="bg-foreground text-background px-5 py-2.5 text-xs uppercase hover:opacity-90 disabled:opacity-50">
                  Propose Terms
                </button>
                <button onClick={() => makerAction("decline")} disabled={acting}
                  className="border border-border px-5 py-2.5 text-xs uppercase hover:bg-surface-raised disabled:opacity-50">
                  Decline
                </button>
              </div>
            </>
          )}

          {commission.status === "PROPOSED" && (
            <p className="text-sm text-muted-foreground">Waiting for the collector to accept your proposal.</p>
          )}

          {commission.status === "ACCEPTED" && (
            <button onClick={() => makerAction("complete")} disabled={acting}
              className="bg-foreground text-background px-5 py-2.5 text-xs uppercase hover:opacity-90 disabled:opacity-50">
              Mark as Delivered
            </button>
          )}
        </div>
      )}

      {/* Collector actions */}
      {!isMaker && commission.status === "PROPOSED" && (
        <div className="border border-border p-6">
          <button onClick={() => makerAction("accept")} disabled={acting}
            className="bg-foreground text-background px-5 py-2.5 text-xs uppercase hover:opacity-90 disabled:opacity-50">
            Accept Proposal
          </button>
        </div>
      )}

      {/* Conversation */}
      <div className="border border-border p-6">
        <h2 className="text-sm uppercase tracking-wider text-muted-foreground mb-4">Messages</h2>

        {messages.length === 0 && !convId && (
          <p className="text-sm text-muted-foreground mb-4">No messages yet. Start the conversation.</p>
        )}

        <div className="space-y-3 mb-4 max-h-80 overflow-y-auto">
          {messages.map((msg) => (
            <div key={msg.id} className={`text-sm ${msg.senderId === userId ? "text-right" : ""}`}>
              <div className={`inline-block max-w-[80%] px-4 py-2 ${
                msg.senderId === userId
                  ? "bg-foreground text-background"
                  : "bg-surface-raised border border-border"
              }`}>
                {msg.body}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {new Date(msg.createdAt).toLocaleTimeString()}
              </p>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <input value={msgBody} onChange={(e) => setMsgBody(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Type a message…"
            className="flex-1 border border-border bg-transparent px-4 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground" />
          <button onClick={sendMessage}
            className="border border-foreground px-4 py-2.5 text-xs uppercase hover:bg-foreground hover:text-background transition-colors">
            Send
          </button>
        </div>
      </div>
    </div>
  )
}
