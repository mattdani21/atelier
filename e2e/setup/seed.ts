/**
 * E2E test data seed.
 * Creates test users, makers, works, and variants via the Prisma client.
 * Call via: npx tsx e2e/setup/seed.ts
 *
 * The script reads DATABASE_URL from the environment and pushes the schema
 * (idempotent, via db push) before seeding if --push is passed.
 */
import { PrismaClient } from "../../src/generated/prisma/client"

const prisma = new PrismaClient()

// ─── Test identifiers ────────────────────────────────────────
const TEST_PREFIX = "e2e_"

const USERS = {
  collector: {
    id: `${TEST_PREFIX}collector`,
    email: "collector@atelier.test",
    name: "E2E Collector",
    role: "COLLECTOR" as const,
  },
  maker: {
    id: `${TEST_PREFIX}maker`,
    email: "maker@atelier.test",
    name: "E2E Maker",
    role: "MAKER" as const,
  },
  maker2: {
    id: `${TEST_PREFIX}maker2`,
    email: "maker2@atelier.test",
    name: "E2E Maker Two",
    role: "MAKER" as const,
  },
  admin: {
    id: `${TEST_PREFIX}admin`,
    email: "admin@atelier.test",
    name: "E2E Admin",
    role: "ADMIN" as const,
  },
}

async function seed() {
  console.log("🌱 Seeding E2E test data…")

  // ── Users ──────────────────────────────────────────────────
  for (const u of Object.values(USERS)) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: {},
      create: { id: u.id, email: u.email, name: u.name, role: u.role, emailVerified: new Date() },
    })
  }

  // ── Collectors ─────────────────────────────────────────────
  await prisma.collector.upsert({
    where: { userId: USERS.collector.id },
    update: {},
    create: { userId: USERS.collector.id, publicHandle: "test_collector" },
  })

  // ── Makers ─────────────────────────────────────────────────
  for (const u of [USERS.maker, USERS.maker2]) {
    await prisma.maker.upsert({
      where: { userId: u.id },
      update: {},
      create: {
        userId: u.id,
        slug: u.id.replace(TEST_PREFIX, ""),
        region: "Cape Town",
        craftCategory: "ceramics",
        bio: "Test maker bio for E2E tests",
        tier: "ADMITTED",
        status: "LIVE",
        stripeAccountId: `acct_${u.id}`,
        stripeOnboarded: true,
      },
    })

    // Create application (already admitted)
    const maker = await prisma.maker.findUnique({ where: { userId: u.id } })
    if (maker) {
      await prisma.makerApplication.upsert({
        where: { makerId: maker.id },
        update: {},
        create: {
          makerId: maker.id,
          payload: { craft: "ceramics", experience: "5 years", portfolio: "https://example.com" },
          status: "ADMITTED",
          decidedAt: new Date(),
        },
      })
    }
  }

  const maker1 = await prisma.maker.findUniqueOrThrow({ where: { userId: USERS.maker.id } })
  const maker2 = await prisma.maker.findUniqueOrThrow({ where: { userId: USERS.maker2.id } })

  // ── Works + Variants ───────────────────────────────────────
  const works = [
    {
      makerId: maker1.id,
      slug: "test-ceramic-vase",
      title: "Test Ceramic Vase",
      editionKind: "OPEN" as const,
      status: "PUBLISHED" as const,
      publishedAt: new Date(),
      description: "A beautiful hand-thrown ceramic vase for testing purchase flows.",
      leadTimeDays: 14,
    },
    {
      makerId: maker2.id,
      slug: "test-wooden-bowl",
      title: "Test Wooden Bowl",
      editionKind: "MADE_TO_ORDER" as const,
      status: "PUBLISHED" as const,
      publishedAt: new Date(),
      description: "A hand-carved wooden bowl from reclaimed timber.",
      leadTimeDays: 21,
    },
  ]

  for (const w of works) {
    const existing = await prisma.work.findUnique({
      where: { makerId_slug: { makerId: w.makerId, slug: w.slug } },
    })

    const work = existing
      ? await prisma.work.update({
          where: { id: existing.id },
          data: w,
        })
      : await prisma.work.create({ data: w })

    // Create variant
    const variantId = `${work.id}_var_default`
    await prisma.workVariant.upsert({
      where: { id: variantId },
      update: {},
      create: {
        id: variantId,
        workId: work.id,
        priceMinor: 150000, // $1,500.00
        currency: "USD",
        stock: 5,
        madeToOrder: w.editionKind === "MADE_TO_ORDER",
      },
    })

    // Create materials (min 3 for listing standards)
    const materials = [
      { name: "Clay", origin: "Western Cape" },
      { name: "Glaze", origin: "Local" },
      { name: "Kiln firing", origin: "In-house" },
    ]

    for (const m of materials) {
      await prisma.workMaterial.create({
        data: { workId: work.id, ...m },
      })
    }

    // Create media (4 images for listing standards)
    for (let i = 0; i < 4; i++) {
      await prisma.workMedia.create({
        data: {
          workId: work.id,
          url: `https://picsum.photos/seed/${work.slug}_${i}/800/800`,
          kind: "PHOTO",
          position: i,
          width: 800,
          height: 800,
        },
      })
    }
  }

  // ── Invite codes ────────────────────────────────────────────
  // Known code so dev/staging smoke tests can sign in (M2).
  await prisma.inviteCode.upsert({
    where: { code: "ATELIER-E2EINVITE" },
    update: {},
    create: {
      code: "ATELIER-E2EINVITE",
      role: "COLLECTOR",
      maxUses: 100,
    },
  })

  console.log("✅ Seed complete.")
  console.log(`   Collector: ${USERS.collector.email}`)
  console.log(`   Maker 1:   ${USERS.maker.email}`)
  console.log(`   Maker 2:   ${USERS.maker2.email}`)
  console.log(`   Admin:     ${USERS.admin.email}`)
  console.log("\n   All users share password: (magic link — no password needed)")
}

seed()
  .catch((e) => {
    console.error("Seed failed:", e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
