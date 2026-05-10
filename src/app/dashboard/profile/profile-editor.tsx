"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export function ProfileEditor({ maker }: { maker: any }) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    const form = e.currentTarget
    const formData = new FormData(form)

    const data: Record<string, unknown> = {
      bio: formData.get("bio") || undefined,
      story: formData.get("story") || undefined,
      region: formData.get("region") || undefined,
      portraitUrl: formData.get("portraitUrl") || undefined,
      workshopPhotos: (formData.get("workshopPhotos") as string)
        .split("\n")
        .map((u) => u.trim())
        .filter(Boolean),
      leadTimeBaseDays: formData.get("leadTimeBaseDays")
        ? parseInt(formData.get("leadTimeBaseDays") as string)
        : undefined,
      shippingOrigin: formData.get("shippingOrigin") || undefined,
      acceptsCommissions: formData.get("acceptsCommissions") === "on",
    }

    try {
      const res = await fetch(`/api/makers/${maker.slug}/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      if (!res.ok) throw new Error("Failed to save")

      setMessage("Profile saved.")
      router.refresh()
    } catch {
      setMessage("Error saving profile.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-2xl">
      {message && (
        <div className={`border px-4 py-3 text-sm ${message.includes("Error") ? "border-destructive text-destructive" : "border-border"}`}>
          {message}
        </div>
      )}

      <fieldset className="space-y-4">
        <legend className="text-lg font-medium mb-2">Identity</legend>
        <FormField label="Short bio" name="bio" type="textarea" defaultValue={maker.bio} hint="Appears on your profile card. 2–3 sentences." />
        <FormField label="Full story" name="story" type="textarea" defaultValue={maker.story} rows={6} hint="Your maker story — background, philosophy, process. Long-form." />
        <FormField label="Region" name="region" defaultValue={maker.region} hint="e.g. 'Pacific Northwest, USA' or 'Cape Town, South Africa'" />
        <FormField label="Portrait photo URL" name="portraitUrl" type="url" defaultValue={maker.portraitUrl} />
        <FormField label="Workshop photos (one URL per line)" name="workshopPhotos" type="textarea" defaultValue={maker.workshopPhotos?.join("\n")} rows={3} hint="Photos of your workshop space" />
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-lg font-medium mb-2">Defaults</legend>
        <FormField label="Base lead time (days)" name="leadTimeBaseDays" type="number" defaultValue={maker.leadTimeBaseDays} hint="Default lead time for new works" />
        <FormField label="Shipping origin (ISO country code)" name="shippingOrigin" defaultValue={maker.shippingOrigin} hint="e.g. US, GB, ZA" />
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="acceptsCommissions"
            defaultChecked={maker.acceptsCommissions}
            className="border border-border bg-transparent"
          />
          Accept custom commissions
        </label>
      </fieldset>

      <button
        type="submit"
        disabled={saving}
        className="border border-foreground px-6 py-3 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save Profile"}
      </button>
    </form>
  )
}

function FormField({
  label,
  name,
  type = "text",
  defaultValue,
  hint,
  rows = 3,
}: {
  label: string
  name: string
  type?: string
  defaultValue?: string | number | null
  hint?: string
  rows?: number
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium mb-2">{label}</label>
      {type === "textarea" ? (
        <textarea
          id={name}
          name={name}
          rows={rows}
          defaultValue={defaultValue || ""}
          className="w-full border border-border bg-transparent px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors resize-y"
        />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          defaultValue={defaultValue || ""}
          className="w-full border border-border bg-transparent px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors"
        />
      )}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
