export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6">
      <h1 className="text-5xl md:text-7xl tracking-tight mb-6">
        Atelier
      </h1>
      <p className="text-xl text-muted-foreground max-w-md text-center leading-relaxed">
        A premium, curated marketplace where craftspeople sell their work
        and build a name as a maker.
      </p>
      <div className="mt-12 flex gap-4">
        <a
          href="/apply"
          className="border border-foreground px-6 py-3 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors"
        >
          Apply to Sell
        </a>
        <a
          href="/makers"
          className="border border-border px-6 py-3 text-sm tracking-wider uppercase hover:bg-surface-raised transition-colors"
        >
          Browse Makers
        </a>
      </div>
    </main>
  )
}
