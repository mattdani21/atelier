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

Currently: **P1 — Pre-Launch Blockers** (P0 complete ✅)
- [x] P0.1 Multi-maker payment splits (cart constraint)
- [x] P0.2 Type checker in CI 
- [x] P0.3 Webhook idempotency (transactional)
- [x] P0.4 Typed platform fee per maker
- [x] P1.1 E2E tests for money paths (22 tests across 5 files)
- [x] P1.2 PDF provenance certificates
- [ ] P1.3 Real services provisioning (awaiting Matt — see docs/P1.3-provisioning.md)
- [x] P1.4 Refund flow
- [x] P1.5 Listing standards enforcement
- See STATUS.md for full P-level progress
