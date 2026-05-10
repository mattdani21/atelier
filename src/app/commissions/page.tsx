import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"

export default async function CommissionsPage() {
  const session = await auth()
  if (!session?.user) redirect("/sign-in")

  return (
    <main className="min-h-screen">
      <CommissionsClient />
    </main>
  )
}

// Client component for fetching
import { CommissionsClient } from "./commissions-client"
