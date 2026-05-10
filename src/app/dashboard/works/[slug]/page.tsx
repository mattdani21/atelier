import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { WorkEditor } from "../work-editor"


export const dynamic = "force-dynamic"

export default async function EditWorkPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const session = await auth()
  const { slug } = await params

  const maker = await prisma.maker.findUnique({ where: { userId: session!.user.id } })
  if (!maker) notFound()

  const work = await prisma.work.findFirst({
    where: { slug, makerId: maker.id },
    include: {
      variants: true,
      materials: true,
      media: { orderBy: { position: "asc" } },
      processNotes: { take: 1 },
    },
  })

  if (!work) notFound()

  return (
    <div>
      <h1 className="text-3xl mb-8">Edit: {work.title}</h1>
      <WorkEditor work={work as any} />
    </div>
  )
}
