"use client"

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-6xl mb-4">500</h1>
      <p className="text-lg text-muted-foreground max-w-sm leading-relaxed">
        Something went wrong on our end. Please try again.
      </p>
      <button
        onClick={reset}
        className="mt-8 border border-border px-6 py-3 text-sm tracking-wider uppercase hover:bg-surface-raised transition-colors"
      >
        Try again
      </button>
    </main>
  )
}
