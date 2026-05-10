import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"

export const dynamic = "force-dynamic"

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const story = await prisma.story.findUnique({ where: { slug }, select: { title: true } })
  return { title: story?.title || "Story" }
}

export default async function StoryPage({ params }: Props) {
  const { slug } = await params
  const story = await prisma.story.findUnique({
    where: { slug },
    include: { maker: { select: { slug: true, portraitUrl: true, craftCategory: true, region: true } } },
  })

  if (!story?.publishedAt) notFound()

  return (
    <main className="min-h-screen">
      <article className="mx-auto max-w-3xl px-6 py-16 md:py-24">
        {/* Header */}
        <header className="mb-12">
          {story.heroMediaUrl && (
            <div className="aspect-[2/1] bg-surface-raised border border-border overflow-hidden mb-8">
              <img src={story.heroMediaUrl} alt={story.title}
                className="w-full h-full object-cover" />
            </div>
          )}
          <h1 className="text-4xl md:text-5xl leading-tight mb-4">{story.title}</h1>
          {story.maker && (
            <Link href={`/makers/${story.maker.slug}`}
              className="inline-flex items-center gap-3 group">
              {story.maker.portraitUrl && (
                <div className="w-10 h-10 bg-surface-raised border border-border overflow-hidden">
                  <img src={story.maker.portraitUrl} alt={story.maker.slug}
                    className="w-full h-full object-cover" />
                </div>
              )}
              <div>
                <span className="text-sm text-muted-foreground">By Atelier · about</span>{" "}
                <span className="text-sm font-medium capitalize group-hover:text-accent transition-colors">
                  {story.maker.slug.replace(/-/g, " ")}
                </span>
                {story.maker.craftCategory && (
                  <span className="text-sm text-muted-foreground ml-2">
                    · {story.maker.craftCategory.replace(/_/g, " ")}
                  </span>
                )}
              </div>
            </Link>
          )}
          <p className="text-sm text-muted-foreground mt-4">
            Published {new Date(story.publishedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
          </p>
        </header>

        {/* Body — simple Markdown rendering */}
        <div className="prose prose-lg max-w-none leading-relaxed whitespace-pre-wrap">
          {story.bodyMarkdown}
        </div>
      </article>
    </main>
  )
}
