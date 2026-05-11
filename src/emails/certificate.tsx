import {
  Html, Head, Preview, Body, Container, Heading, Text, Hr, Link,
} from "@react-email/components"

interface CertificateEmailProps {
  collectorName?: string
  workTitle: string
  makerName: string
  editionNumber: number
  verifyUrl: string
  pdfUrl?: string
}

export function CertificateEmail({
  collectorName = "Collector",
  workTitle,
  makerName,
  editionNumber,
  verifyUrl,
  pdfUrl,
}: CertificateEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your Certificate of Provenance is ready — {workTitle} by {makerName}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Atelier</Heading>
          <Hr style={hr} />
          <Text style={text}>Dear {collectorName},</Text>
          <Text style={text}>
            Your Certificate of Provenance for <strong>{workTitle}</strong> has been
            generated. This certificate is cryptographically signed and verifiable —
            it confirms the authenticity and origin of your piece.
          </Text>

          <div style={certBox}>
            <Text style={{ ...text, marginBottom: 4 }}>
              <strong>{workTitle}</strong>
            </Text>
            <Text style={makerText}>by {makerName}</Text>
            <Text style={editionText}>Edition #{editionNumber}</Text>
          </div>

          <Link href={verifyUrl} style={button}>
            Verify Certificate
          </Link>

          {pdfUrl && (
            <Link href={pdfUrl} style={secondaryButton}>
              Download PDF
            </Link>
          )}

          <Text style={text}>
            You can also verify this certificate at any time by scanning the QR code
            on the PDF or visiting the verification page.
          </Text>

          <Hr style={hr} />
          <Text style={footer}>
            Atelier — A curated marketplace for craftspeople
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

const body = { backgroundColor: "#FAFAF7", fontFamily: "Georgia, serif", padding: "40px 0" }
const container = { maxWidth: "560px", margin: "0 auto", padding: "40px", backgroundColor: "#FFFFFF", border: "1px solid #E8E4DF" }
const h1: React.CSSProperties = { fontSize: "28px", fontWeight: "400", margin: "0 0 8px", color: "#1A1A1A" }
const hr = { borderColor: "#E8E4DF", margin: "24px 0" }
const text = { fontSize: "16px", lineHeight: "1.6", color: "#1A1A1A", margin: "0 0 16px" }
const makerText = { fontSize: "14px", color: "#6B6762", margin: "0 0 4px" }
const editionText = { fontSize: "12px", color: "#9E9A95", margin: "0" }
const certBox = { padding: "16px 20px", backgroundColor: "#FAFAF7", borderLeft: "2px solid #C5A572", marginBottom: "24px" }
const button = { display: "inline-block", padding: "14px 28px", backgroundColor: "#1A1A1A", color: "#FAFAF7", textDecoration: "none", fontSize: "14px", letterSpacing: "0.05em", textTransform: "uppercase" as const, margin: "0 12px 24px 0" }
const secondaryButton = { display: "inline-block", padding: "14px 28px", backgroundColor: "transparent", color: "#1A1A1A", textDecoration: "none", fontSize: "14px", letterSpacing: "0.05em", border: "1px solid #D4D0C8", textTransform: "uppercase" as const, margin: "0 0 24px" }
const footer = { fontSize: "12px", color: "#9E9A95", margin: "0" }
