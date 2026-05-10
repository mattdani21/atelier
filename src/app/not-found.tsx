export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-6xl mb-4">404</h1>
      <p className="text-lg text-muted-foreground max-w-sm leading-relaxed">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <a
        href="/"
        className="mt-8 border border-border px-6 py-3 text-sm tracking-wider uppercase hover:bg-surface-raised transition-colors"
      >
        Return home
      </a>
    </main>
  )
}
