import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ProfileEditor } from "./profile-editor"


export const dynamic = "force-dynamic"

export default async function DashboardProfilePage() {
  const session = await auth()
  const maker = await prisma.maker.findUnique({
    where: { userId: session!.user.id },
  })

  if (!maker) return null

  return (
    <div>
      <h1 className="text-3xl mb-8">Edit Profile</h1>
      <ProfileEditor maker={maker as any} />
    </div>
  )
}
