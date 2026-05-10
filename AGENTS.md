# Atelier — Development Guide

A premium, curated marketplace where craftspeople sell their work.

## Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, shadcn/ui v4 (heavily restyled)
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** Auth.js v5 (magic link via Resend)
- **Payments:** Stripe Connect
- **CMS:** Editorial models in app DB (Payload CMS deferred to Phase 4)

## Getting Started

```bash
cp .env .env.local      # Edit with your values
npm install
npx prisma generate
npx prisma db push      # Or migrate for production
npm run dev
```

## Project Structure

```
atelier/
├── prisma/
│   └── schema.prisma    # Full data model (§10 of spec)
├── src/
│   ├── app/             # App Router pages
│   │   ├── api/auth/    # Auth.js route handler
│   │   ├── sign-in/     # Auth pages
│   │   └── layout.tsx   # Root layout + fonts
│   ├── components/      # shadcn/ui + custom
│   ├── generated/       # Prisma client (auto-generated)
│   └── lib/             # Auth, Prisma, utils
└── docs/                # Feature docs per §15
```

## Key Conventions

- Money stored in minor units (`*_minor`). Display with `formatCurrency()`.
- All inputs validated with Zod (add validators in `src/lib/validators/`).
- Role-based access: GUEST, COLLECTOR, MAKER, CURATOR, ADMIN.
- Editorial typography: Instrument Serif for headings, Inter for UI.
- Design tokens in `globals.css` — modify there, not in components.

## Phase

Currently: **Phase 0 — Foundation**
- [ ] Repo scaffolded
- [ ] CI pipeline
- [ ] Database provisioned
- [ ] Auth flow end-to-end
- [ ] Demo: sign up, log in, see empty state
