"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { craftCategories } from "@/lib/validators/application"
import type { SubmitApplicationInput } from "@/lib/validators/application"

interface Props {
  existingStatus: string | null
  application: { status: string; submittedAt: string } | null
}

export function ApplyForm({ existingStatus, application }: Props) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Show status if already applied
  if (existingStatus && existingStatus !== "DECLINED") {
    return (
      <div className="border border-border p-8">
        <h2 className="text-2xl mb-2">
          {existingStatus === "SUBMITTED" && "Application Submitted"}
          {existingStatus === "IN_REVIEW" && "Under Review"}
          {existingStatus === "ADMITTED" && "Application Approved"}
          {existingStatus === "ONBOARDING" && "Admitted — Complete Onboarding"}
        </h2>
        <p className="text-muted-foreground leading-relaxed">
          {existingStatus === "SUBMITTED" && "Your application has been received. Our jury will review it within 2–3 weeks."}
          {existingStatus === "IN_REVIEW" && "Your application is being reviewed by our jury. We'll notify you by email."}
          {existingStatus === "ADMITTED" && "Congratulations! Check your email for next steps."}
          {existingStatus === "ONBOARDING" && "You've been admitted. Head to your dashboard to complete setup."}
        </p>
        {existingStatus === "ONBOARDING" && (
          <a
            href="/dashboard"
            className="inline-block mt-6 border border-foreground px-6 py-3 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors"
          >
            Go to Dashboard
          </a>
        )}
        {application && (
          <p className="mt-4 text-sm text-muted-foreground">
            Submitted {new Date(application.submittedAt).toLocaleDateString()}
          </p>
        )}
      </div>
    )
  }

  if (success) {
    return (
      <div className="border border-border p-8">
        <h2 className="text-2xl mb-2">Application Submitted</h2>
        <p className="text-muted-foreground leading-relaxed mb-4">
          Thank you for applying to Atelier. Our jury reviews applications within
          2–3 weeks. You&apos;ll receive an email at each stage of the review.
        </p>
        <p className="text-sm text-muted-foreground">
          In the meantime, you can prepare portfolio-quality photographs of your
          work and workshop — we&apos;ll ask for them during onboarding.
        </p>
      </div>
    )
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const form = e.currentTarget
    const formData = new FormData(form)

    const data: Record<string, unknown> = {
      fullName: formData.get("fullName"),
      email: formData.get("email"),
      workshopName: formData.get("workshopName") || undefined,
      craftCategory: formData.get("craftCategory"),
      craftDescription: formData.get("craftDescription"),
      workImageUrls: (formData.get("workImageUrls") as string)
        .split("\n")
        .map((u) => u.trim())
        .filter(Boolean),
      materialsStatement: formData.get("materialsStatement"),
      pricingRange: formData.get("pricingRange"),
      websiteUrl: formData.get("websiteUrl") || undefined,
      instagramHandle: formData.get("instagramHandle") || undefined,
      existingMarketplaces: formData.get("existingMarketplaces") || undefined,
      whyAtelier: formData.get("whyAtelier"),
    }

    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to submit")
      }

      setSuccess(true)
      router.refresh()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="border border-destructive p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Identity */}
      <fieldset className="space-y-4">
        <legend className="text-lg font-medium mb-2">About you</legend>
        <InputRow label="Full name" name="fullName" required />
        <InputRow label="Email" name="email" type="email" required />
        <InputRow
          label="Workshop / studio name (optional)"
          name="workshopName"
          hint="How your workshop will appear on Atelier"
        />
      </fieldset>

      {/* Craft */}
      <fieldset className="space-y-4">
        <legend className="text-lg font-medium mb-2">Your craft</legend>
        <div>
          <label className="block text-sm font-medium mb-2">Primary craft</label>
          <select
            name="craftCategory"
            required
            className="w-full border border-border bg-transparent px-4 py-3 text-base focus:outline-none focus:border-foreground transition-colors appearance-none"
          >
            <option value="">Select a craft…</option>
            {craftCategories.map((c) => (
              <option key={c} value={c}>
                {c.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
              </option>
            ))}
          </select>
        </div>
        <TextAreaRow
          label="Describe your craft and process"
          name="craftDescription"
          required
          hint="Minimum 50 characters. Tell us about your techniques, materials, and approach."
        />
      </fieldset>

      {/* Work samples */}
      <fieldset className="space-y-4">
        <legend className="text-lg font-medium mb-2">Work samples</legend>
        <TextAreaRow
          label="Image URLs (5–10)"
          name="workImageUrls"
          required
          hint="Paste one URL per line. These should be your best work — well-lit, neutral background, high resolution."
          rows={6}
        />
      </fieldset>

      {/* Materials & pricing */}
      <fieldset className="space-y-4">
        <legend className="text-lg font-medium mb-2">Materials &amp; pricing</legend>
        <TextAreaRow
          label="Materials sourcing statement"
          name="materialsStatement"
          required
          hint="Where do your materials come from? What do you use and why?"
        />
        <InputRow
          label="Typical pricing range"
          name="pricingRange"
          required
          hint="e.g. $200–800 for a bag, $50–150 for small goods"
        />
      </fieldset>

      {/* External presence */}
      <fieldset className="space-y-4">
        <legend className="text-lg font-medium mb-2">Where to find you</legend>
        <InputRow label="Website (optional)" name="websiteUrl" type="url" />
        <InputRow label="Instagram handle (optional)" name="instagramHandle" />
        <TextAreaRow
          label="Do you sell elsewhere? (optional)"
          name="existingMarketplaces"
          hint="Etsy, craft fairs, galleries, etc."
        />
      </fieldset>

      {/* Why Atelier */}
      <fieldset className="space-y-4">
        <legend className="text-lg font-medium mb-2">Why Atelier?</legend>
        <TextAreaRow
          label="Tell us why you'd like to join"
          name="whyAtelier"
          required
          hint="Minimum 50 characters. What attracts you to a curated, editorial marketplace?"
        />
      </fieldset>

      <button
        type="submit"
        disabled={submitting}
        className="w-full border border-foreground px-6 py-4 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50"
      >
        {submitting ? "Submitting…" : "Submit Application"}
      </button>
    </form>
  )
}

// Reusable form rows
function InputRow({
  label,
  name,
  type = "text",
  required,
  hint,
}: {
  label: string
  name: string
  type?: string
  required?: boolean
  hint?: string
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium mb-2">
        {label}
        {required && <span className="text-muted-foreground ml-1">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        className="w-full border border-border bg-transparent px-4 py-3 text-base placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors"
      />
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function TextAreaRow({
  label,
  name,
  required,
  hint,
  rows = 4,
}: {
  label: string
  name: string
  required?: boolean
  hint?: string
  rows?: number
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium mb-2">
        {label}
        {required && <span className="text-muted-foreground ml-1">*</span>}
      </label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        required={required}
        className="w-full border border-border bg-transparent px-4 py-3 text-base placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors resize-y"
      />
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
