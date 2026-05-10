"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"

const links = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/profile", label: "Profile" },
  { href: "/dashboard/works", label: "Works" },
  { href: "/dashboard/orders", label: "Orders" },
  { href: "/dashboard/commissions", label: "Commissions" },
  { href: "/dashboard/settings", label: "Settings" },
]

export function DashboardNav({ maker }: { maker: any }) {
  const pathname = usePathname()

  return (
    <nav className="w-56 border-r border-border flex flex-col min-h-screen bg-surface">
      <div className="px-5 py-6 border-b border-border">
        <Link href="/" className="text-xl tracking-tight">
          Atelier
        </Link>
        <p className="text-xs text-muted-foreground mt-1">
          {maker.tier === "APPLICANT" && "Applicant"}
          {maker.tier === "ADMITTED" && "Admitted"}
          {maker.tier === "ESTABLISHED" && "Established"}
          {maker.tier === "MASTER" && "Master"}
        </p>
      </div>

      <div className="flex-1 py-4">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`block px-5 py-2.5 text-sm transition-colors ${
              pathname === link.href
                ? "text-foreground bg-surface-raised"
                : "text-muted-foreground hover:text-foreground hover:bg-surface-raised"
            }`}
          >
            {link.label}
          </Link>
        ))}
      </div>

      <div className="px-5 py-4 border-t border-border">
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Sign out
        </button>
      </div>
    </nav>
  )
}
