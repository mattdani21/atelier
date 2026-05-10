export default function AuthErrorPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-4xl mb-4">Authentication Error</h1>
      <p className="text-lg text-muted-foreground max-w-sm leading-relaxed">
        Something went wrong during sign in. Please try again.
      </p>
      <a
        href="/sign-in"
        className="mt-8 border border-border px-6 py-3 text-sm tracking-wider uppercase hover:bg-surface-raised transition-colors"
      >
        Try again
      </a>
    </main>
  )
}
