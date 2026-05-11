/**
 * Staging seed — P2.9
 *
 * Creates 30 realistic makers, 80+ works, 15 orders in varied states,
 * 5 active commissions, and collectors with purchase history.
 * Designed to make the staging environment feel live.
 *
 * Usage: npx tsx prisma/seed-staging.ts
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

// ─── Maker data (30) ─────────────────────────────────────────

const CRAFT_CATEGORIES = [
  "ceramics", "woodworking", "jewellery", "textiles", "leatherwork",
  "glass", "metalwork", "furniture", "papercraft", "stonework",
]

const REGIONS = [
  "Cape Town", "Johannesburg", "Durban", "Stellenbosch", "Franschhoek",
  "Knysna", "Pretoria", "Port Elizabeth", "Bloemfontein", "Paarl",
]

const MASTER_NAMES = [
  "Lindiwe Khumalo", "Jan van der Merwe", "Thandi Nkosi", "Pieter Botha",
]

const ESTABLISHED_NAMES = [
  "Amahle Dlamini", "Ruan de Villiers", "Zinhle Mthembu", "Christo Naude",
  "Naledi Molefe", "Willem Jansen van Rensburg", "Busisiwe Zulu",
  "Hendrik Venter", "Nosipho Cele", "Dawid Coetzee",
]

const ADMITTED_NAMES = [
  "Lerato Mokoena", "Stephan Smit", "Thembi Ndlovu", "Jacques du Plessis",
  "Precious Mahlangu", "Marius van Wyk", "Ayanda Dube", "Frikkie Steyn",
  "Gugu Ngcobo", "Barend Prinsloo",
]

const APPLICANT_NAMES = [
  "Sipho Buthelezi", "Kobus Rossouw", "Nthabiseng Motaung",
  "Gerhard Swanepoel", "Zanele Shabalala", "Andre Lottering",
]

// ─── Work templates per craft ─────────────────────────────────

const WORK_TEMPLATES: Record<string, Array<{ title: string; edition: string; price: number; material: string; description: string }>> = {
  ceramics: [
    { title: "Coiled Stoneware Vessel", edition: "ONE_OF_ONE", price: 340000, material: "Wild clay, wood ash glaze", description: "Hand-coiled over three weeks using clay sourced from the Bokkeveld shale deposits. Fired in a wood-burning anagama kiln for 72 hours, producing unpredictable ash patterns that make each firing unique." },
    { title: "Porcelain Tea Set — 6 Cups", edition: "LIMITED", price: 520000, material: "Limoges porcelain, cobalt oxide", description: "Thin-walled porcelain cups thrown to 1.2mm thickness. The cobalt decoration is applied using a traditional Chinese brush technique learned during a residency in Jingdezhen." },
    { title: "Raku-Fired Planter Set", edition: "OPEN", price: 180000, material: "Raku clay, crackle glaze", description: "Three nesting planters in graduating sizes. Each piece is removed from the kiln at 1000°C and placed in combustible material, creating the characteristic crackle pattern." },
  ],
  woodworking: [
    { title: "Kiaat Writing Desk", edition: "MADE_TO_ORDER", price: 1800000, material: "Kiaat, brass inlay", description: "Solid kiaat desk with hand-cut dovetail joints and brass string inlay. The kiaat was salvaged from a 120-year-old farmhouse in the Karoo. Lead time: 6–8 weeks." },
    { title: "Turned Wild Olive Bowl", edition: "OPEN", price: 95000, material: "Wild olive", description: "Bowl turned from a single piece of wild olive harvested after a storm in the Cederberg. The grain tells the story of the tree's slow growth in arid conditions." },
  ],
  jewellery: [
    { title: "18K Gold Cuff — Granulation", edition: "ONE_OF_ONE", price: 2400000, material: "18K Fairmined gold", description: "Cuff bracelet using the ancient Etruscan granulation technique. Over 2,000 individual gold spheres, each hand-placed and fused without solder." },
    { title: "Sterling Silver Stacking Rings", edition: "OPEN", price: 65000, material: "Recycled sterling silver", description: "Set of five stacking rings in varying textures — hammered, brushed, polished, satin, and sand-cast. Each finish catches light differently." },
  ],
  textiles: [
    { title: "Handwoven Mohair Throw", edition: "MADE_TO_ORDER", price: 580000, material: "Angora mohair, merino wool", description: "Woven on a 100-year-old floor loom using mohair from the Karoo and merino from the Drakensberg. The pattern is adapted from traditional Ndebele geometric designs." },
  ],
  leatherwork: [
    { title: "Full-Grain Leather Weekender", edition: "MADE_TO_ORDER", price: 850000, material: "Vegetable-tanned bovine leather", description: "Weekender bag in full-grain leather with hand-stitched handles and solid brass hardware. The leather is tanned using mimosa bark extract in a 6-week process." },
  ],
  glass: [
    { title: "Blown Glass Chandelier — 8 Arms", edition: "MADE_TO_ORDER", price: 3200000, material: "Murano glass, wrought iron", description: "Eight-arm chandelier with hand-blown glass shades in amethyst and clear. Each shade is individually shaped while molten and annealed for 48 hours." },
  ],
  metalwork: [
    { title: "Forged Steel Fireplace Set", edition: "MADE_TO_ORDER", price: 750000, material: "High-carbon steel, brass", description: "Five-piece fireplace set with hand-forged poker, tongs, shovel, brush, and stand. Each piece is forged from a single bar of high-carbon steel and oil-blackened." },
  ],
}

// ─── Seed execution ───────────────────────────────────────────

async function seed() {
  console.log("🌱 Seeding staging environment with 30 makers…")

  let userSeq = 0
  const allMakers: Array<{ id: string; userId: string; tier: string; craftCategory: string }> = []

  // ── 1. Create master makers (4) ──────────────────────────────
  for (const name of MASTER_NAMES) {
    const maker = await createMaker(name, "MASTER", userSeq++)
    allMakers.push(maker)
  }

  // ── 2. Create established makers (10) ────────────────────────
  for (const name of ESTABLISHED_NAMES) {
    const maker = await createMaker(name, "ESTABLISHED", userSeq++)
    allMakers.push(maker)
  }

  // ── 3. Create admitted makers (10) ───────────────────────────
  for (const name of ADMITTED_NAMES) {
    const maker = await createMaker(name, "ADMITTED", userSeq++)
    allMakers.push(maker)
  }

  // ── 4. Create applicants (6) ─────────────────────────────────
  for (const name of APPLICANT_NAMES) {
    const maker = await createMaker(name, "APPLICANT", userSeq++)
    allMakers.push(maker)
  }

  // ── 5. Create works for live makers ──────────────────────────
  const liveMakers = allMakers.filter((m) => m.tier !== "APPLICANT")
  let workCount = 0

  for (const maker of liveMakers) {
    const category = maker.craftCategory
    const templates = WORK_TEMPLATES[category] || WORK_TEMPLATES["ceramics"]
    const numWorks = maker.tier === "MASTER" ? 5 : Math.floor(Math.random() * 3) + 2

    for (let i = 0; i < numWorks; i++) {
      const t = templates[i % templates.length]
      await createWork(maker.id, t, workCount++)
    }

    // Edge case: one admitted maker has no published works (newly admitted)
    if (maker.tier === "ADMITTED" && allMakers.indexOf(maker) === 16) {
      continue // skip creating works — edge case
    }
  }

  // ── 6. Create collectors ─────────────────────────────────────
  const collectors = await createCollectors(8)

  // ── 7. Create orders in varied states ────────────────────────
  await createOrders(collectors, liveMakers)

  // ── 8. Create commissions ────────────────────────────────────
  await createCommissions(collectors, liveMakers)

  console.log(`\n✅ Staging seed complete.`)
  console.log(`   Makers: ${allMakers.length} (${MASTER_NAMES.length} master, ${ESTABLISHED_NAMES.length} established, ${ADMITTED_NAMES.length} admitted, ${APPLICANT_NAMES.length} applicant)`)
  console.log(`   Works: ${workCount}+`)
  console.log(`   Collectors: ${collectors.length}`)
}

// ─── Helpers ──────────────────────────────────────────────────

async function createMaker(name: string, tier: string, seq: number) {
  const userId = `seed_user_${seq}_${Date.now()}`
  const slug = name.toLowerCase().replace(/\s+/g, "-")
  const craft = CRAFT_CATEGORIES[seq % CRAFT_CATEGORIES.length]
  const region = REGIONS[seq % REGIONS.length]

  await prisma.user.create({
    data: {
      id: userId,
      email: `${slug}@atelier-seed.test`,
      name,
      role: tier === "APPLICANT" ? "MAKER" : "MAKER",
      emailVerified: new Date(),
    },
  })

  const maker = await prisma.maker.create({
    data: {
      userId,
      slug,
      region,
      craftCategory: craft,
      bio: `${name} is a ${craft} artisan based in ${region}. Their work explores the intersection of traditional techniques and contemporary form.`,
      story: `${name} has been working with ${craft} for over a decade. Their journey began in a small workshop in ${region}, where they apprenticed under a master craftsman. Today, their work is collected internationally and has been featured in design publications across Africa and Europe.`,
      tier: tier as any,
      status: tier === "APPLICANT" ? "SUBMITTED" : "LIVE",
      stripeAccountId: tier !== "APPLICANT" ? `acct_seed_${slug}` : null,
      stripeOnboarded: tier !== "APPLICANT",
      platformFeeBps: tier === "MASTER" ? 1000 : 1200,
    },
  })

  return { id: maker.id, userId, tier, craftCategory: craft }
}

async function createWork(makerId: string, template: any, seq: number) {
  const slug = `${template.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${seq}`
  const statuses: Array<"PUBLISHED" | "DRAFT" | "ARCHIVED" | "SOLD_OUT"> = ["PUBLISHED", "PUBLISHED", "PUBLISHED", "PUBLISHED", "DRAFT", "ARCHIVED", "SOLD_OUT"]
  const status = statuses[seq % statuses.length]

  const work = await prisma.work.create({
    data: {
      makerId,
      slug,
      title: template.title,
      description: template.description,
      editionKind: template.edition as any,
      leadTimeDays: Math.floor(Math.random() * 28) + 7,
      status,
      publishedAt: status === "PUBLISHED" ? new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000) : null,
    },
  })

  // Create variant
  await prisma.workVariant.create({
    data: {
      workId: work.id,
      priceMinor: template.price + Math.floor(Math.random() * 50000),
      currency: "USD",
      stock: Math.floor(Math.random() * 5) + 1,
      madeToOrder: template.edition === "MADE_TO_ORDER",
    },
  })

  // Create materials (3)
  const materials = template.material ? template.material.split(", ").slice(0, 3) : ["Primary material", "Secondary finish", "Hardware"]
  for (const m of materials) {
    await prisma.workMaterial.create({
      data: { workId: work.id, name: m, origin: REGIONS[Math.floor(Math.random() * REGIONS.length)] },
    })
  }

  // Create process notes
  await prisma.workProcessNote.create({
    data: {
      workId: work.id,
      hours: Math.floor(Math.random() * 40) + 5,
      technique: ["Hand-thrown", "Hand-carved", "Hand-forged", "Hand-woven", "Hand-blown"][Math.floor(Math.random() * 5)],
      notes: "Each piece is made to order with careful attention to material provenance.",
    },
  })

  return work
}

async function createCollectors(count: number) {
  const collectors: Array<{ id: string; userId: string }> = []
  for (let i = 0; i < count; i++) {
    const userId = `seed_collector_${i}_${Date.now()}`
    await prisma.user.create({
      data: {
        id: userId,
        email: `collector${i}@atelier-seed.test`,
        name: ["Emma Thompson", "David Chen", "Priya Patel", "Michael Okafor", "Sofia Rodriguez", "James Kim", "Aisha Mohammed", "Thomas Wright"][i],
        role: "COLLECTOR",
        emailVerified: new Date(),
      },
    })
    const c = await prisma.collector.create({
      data: { userId, publicHandle: `collector_${i}` },
    })
    collectors.push({ id: c.id, userId })
  }
  return collectors
}

async function createOrders(collectors: Array<{ id: string }>, makers: Array<{ id: string }>) {
  const liveMakers = makers.filter((m) => true)
  const statuses = ["PENDING", "CONFIRMED", "IN_PROGRESS", "SHIPPED", "DELIVERED", "CANCELLED"]
  const orderCount = 15

  for (let i = 0; i < orderCount; i++) {
    const collector = collectors[i % collectors.length]
    const maker = liveMakers[i % liveMakers.length]
    const status = statuses[i % statuses.length]

    // Find a published work from this maker
    const work = await prisma.work.findFirst({
      where: { makerId: maker.id, status: "PUBLISHED" },
      include: { variants: { take: 1 } },
    })

    if (!work || !work.variants.length) continue

    const variant = work.variants[0]
    const order = await prisma.order.create({
      data: {
        collectorId: collector.id,
        status: status as any,
        totalMinor: variant.priceMinor,
        currency: "USD",
        stripeSessionId: `cs_seed_${i}`,
        createdAt: new Date(Date.now() - (i + 1) * 3 * 24 * 60 * 60 * 1000), // Spread over time
        items: {
          create: {
            workVariantId: variant.id,
            makerId: maker.id,
            priceMinor: variant.priceMinor,
            leadTimeDays: work.leadTimeDays,
          },
        },
      },
    })

    // Create shipment for SHIPPED/DELIVERED orders
    if (status === "SHIPPED" || status === "DELIVERED") {
      await prisma.shipment.create({
        data: {
          orderId: order.id,
          makerId: maker.id,
          carrier: ["DHL", "FedEx", "UPS"][i % 3],
          tracking: `TRACK-SEED-${i}`,
          status: status === "DELIVERED" ? "delivered" : "shipped",
        },
      })

      // Add a provenance certificate for shipped orders
      await prisma.provenanceCertificate.create({
        data: {
          workId: work.id,
          editionNumber: i + 1,
          hash: `seed-cert-hash-${i}`,
          pdfUrl: `https://storage.example.com/certs/seed-${i}.pdf`,
          issuedAt: new Date(),
        },
      })
    }

    // Add progress photos for in-progress orders
    if (status === "IN_PROGRESS") {
      await prisma.orderItem.updateMany({
        where: { orderId: order.id },
        data: {
          progressPhotos: [
            `https://picsum.photos/seed/progress_${i}a/400/400`,
            `https://picsum.photos/seed/progress_${i}b/400/400`,
          ],
        },
      })
    }
  }
}

async function createCommissions(collectors: Array<{ id: string }>, makers: Array<{ id: string }>) {
  const statuses = ["SUBMITTED", "PROPOSED", "ACCEPTED", "IN_PROGRESS", "DELIVERED"]
  const count = 5

  for (let i = 0; i < count; i++) {
    const collector = collectors[i % collectors.length]
    const maker = makers[i % makers.length]

    await prisma.commission.create({
      data: {
        collectorId: collector.id,
        makerId: maker.id,
        brief: `I would like a custom piece inspired by traditional ${maker.id.slice(-4)} techniques, with a modern interpretation suitable for a contemporary space.`,
        budgetBand: ["500-1000", "1000-3000", "3000-5000"][i % 3],
        status: statuses[i] as any,
        totalMinor: [95000, 240000, 420000][i % 3],
        currency: "USD",
        milestones: [
          { description: "Design concept & approval", amountMinor: 30000, status: "paid" },
          { description: "Production", amountMinor: 40000, status: "pending" },
          { description: "Finishing & delivery", amountMinor: 25000, status: "pending" },
        ],
        createdAt: new Date(Date.now() - (i + 2) * 7 * 24 * 60 * 60 * 1000),
      },
    })
  }
}

seed()
  .catch((e) => {
    console.error("Seed failed:", e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
