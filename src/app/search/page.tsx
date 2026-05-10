import { SearchClient } from "./search-client"
import { craftCategories } from "@/lib/validators/application"

export default function SearchPage() {
  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <h1 className="text-4xl mb-8">Search</h1>
        <SearchClient categories={craftCategories} />
      </div>
    </main>
  )
}
