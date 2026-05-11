import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"

export default async function VerifyPage({
  params,
}: {
  params: Promise<{ hash: string }>
}) {
  const { hash } = await params

  const cert = await prisma.provenanceCertificate.findFirst({
    where: { hash },
    include: {
      work: {
        include: {
          maker: {
            select: {
              slug: true,
              tier: true,
              region: true,
              craftCategory: true,
              portraitUrl: true,
            },
          },
          materials: true,
          processNotes: { take: 1 },
          media: { where: { kind: "PHOTO" }, orderBy: { position: "asc" }, take: 1 },
        },
      },
    },
  })

  if (!cert) notFound()

  const work = cert.work
  const maker = work?.maker
  const processNote = work?.processNotes?.[0]
  const workImage = work?.media?.[0]
  const makerPage = maker ? `/makers/${maker.slug}` : "#"
  const workPage = `/works/${work.slug}`

  return (
    <div style={{
      minHeight: "100vh",
      background: "#FAFAF7",
      fontFamily: "Inter, system-ui, sans-serif",
      color: "#262626",
    }}>
      <div style={{
        maxWidth: 720,
        margin: "0 auto",
        padding: "60px 24px",
      }}>
        {/* Header */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 40,
        }}>
          <div>
            <h1 style={{
              fontFamily: "Instrument Serif, Georgia, serif",
              fontSize: 14,
              letterSpacing: "0.2em",
              color: "#C5A572",
              marginBottom: 4,
            }}>
              ATELIER
            </h1>
            <p style={{ fontSize: 13, color: "#696969", margin: 0 }}>
              Certificate of Provenance
            </p>
          </div>
          <span style={{
            fontSize: 11,
            color: "#696969",
            background: "rgba(197,165,114,0.15)",
            padding: "4px 12px",
            borderRadius: 4,
          }}>
            VERIFIED ✓
          </span>
        </div>

        {/* Certificate card */}
        <div style={{
          background: "white",
          borderRadius: 8,
          border: "1px solid #E8E4D9",
          padding: 40,
        }}>
          {/* Work image */}
          {workImage && (
            <img
              src={workImage.url}
              alt={work.title}
              style={{
                width: "100%",
                maxHeight: 360,
                objectFit: "cover",
                borderRadius: 6,
                marginBottom: 32,
              }}
            />
          )}

          {/* Title */}
          <h2 style={{
            fontFamily: "Instrument Serif, Georgia, serif",
            fontSize: 28,
            fontWeight: 400,
            marginBottom: 8,
          }}>
            {work.title}
          </h2>
          <p style={{ fontSize: 15, color: "#696969", marginBottom: 32 }}>
            Created by{" "}
            <a
              href={makerPage}
              style={{ color: "#C5A572", textDecoration: "none", fontWeight: 500 }}
            >
              {maker?.slug?.replace(/-/g, " ")}
            </a>
            {" · "}
            <a
              href={workPage}
              style={{ color: "#696969", textDecoration: "underline" }}
            >
              View work
            </a>
          </p>

          {/* Metadata grid */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "20px 32px",
            marginBottom: 32,
          }}>
            <div>
              <p style={{ fontSize: 10, color: "#696969", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>
                Edition
              </p>
              <p style={{ fontSize: 14, fontWeight: 500 }}>
                #{cert.editionNumber} · {work.editionKind.replace(/_/g, " ")}
              </p>
            </div>
            <div>
              <p style={{ fontSize: 10, color: "#696969", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>
                Issued
              </p>
              <p style={{ fontSize: 14, fontWeight: 500 }}>
                {cert.issuedAt.toLocaleDateString("en-ZA", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
            {maker?.tier && (
              <div>
                <p style={{ fontSize: 10, color: "#696969", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>
                  Maker Tier
                </p>
                <p style={{ fontSize: 14, fontWeight: 500 }}>{maker.tier}</p>
              </div>
            )}
            {maker?.region && (
              <div>
                <p style={{ fontSize: 10, color: "#696969", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>
                  Region
                </p>
                <p style={{ fontSize: 14, fontWeight: 500 }}>{maker.region}</p>
              </div>
            )}
            {processNote?.technique && (
              <div>
                <p style={{ fontSize: 10, color: "#696969", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>
                  Technique
                </p>
                <p style={{ fontSize: 14, fontWeight: 500 }}>{processNote.technique}</p>
              </div>
            )}
            {processNote?.hours && (
              <div>
                <p style={{ fontSize: 10, color: "#696969", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>
                  Hours
                </p>
                <p style={{ fontSize: 14, fontWeight: 500 }}>{processNote.hours} hours</p>
              </div>
            )}
          </div>

          {/* Materials */}
          {work.materials.length > 0 && (
            <div style={{ marginBottom: 32 }}>
              <p style={{ fontSize: 10, color: "#696969", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                Materials
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {work.materials.map((m) => (
                  <span
                    key={m.id}
                    style={{
                      fontSize: 12,
                      background: "#F5F3ED",
                      padding: "4px 10px",
                      borderRadius: 4,
                      color: "#59554B",
                    }}
                  >
                    {m.name}{m.origin ? ` (${m.origin})` : ""}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Divider */}
          <div style={{
            borderTop: "1px solid #C5A572",
            opacity: 0.3,
            marginBottom: 24,
          }} />

          {/* Hash + verification */}
          <div>
            <p style={{ fontSize: 10, color: "#696969", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>
              Verification Hash
            </p>
            <p style={{
              fontSize: 12,
              fontFamily: "monospace",
              color: "#8C8273",
              background: "#F5F3ED",
              padding: "8px 12px",
              borderRadius: 4,
              wordBreak: "break-all",
            }}>
              {cert.hash}
            </p>
          </div>

          {cert.pdfUrl && (
            <div style={{ marginTop: 24 }}>
              <a
                href={cert.pdfUrl}
                download
                style={{
                  display: "inline-block",
                  padding: "10px 20px",
                  background: "#C5A572",
                  color: "white",
                  textDecoration: "none",
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                Download PDF Certificate
              </a>
            </div>
          )}
        </div>

        {/* Footer */}
        <p style={{
          fontSize: 11,
          color: "#B5B0A4",
          textAlign: "center",
          marginTop: 32,
        }}>
          This certificate was generated by Atelier and cryptographically hashed.
          The maker's identity has been verified through the Atelier jury process.
        </p>
      </div>
    </div>
  )
}
