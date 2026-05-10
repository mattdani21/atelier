import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Heading,
  Text,
  Hr,
} from "@react-email/components"

interface ApplicationReceivedProps {
  makerName: string
  craftCategory: string
}

export function ApplicationReceivedEmail({
  makerName = "Maker",
  craftCategory = "your craft",
}: ApplicationReceivedProps) {
  return (
    <Html>
      <Head />
      <Preview>Your application to Atelier has been received</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Atelier</Heading>
          <Hr style={hr} />
          <Text style={text}>
            Dear {makerName},
          </Text>
          <Text style={text}>
            Thank you for applying to sell on Atelier. Your application
            has been received and our jury will review it within two to
            three weeks.
          </Text>
          <Text style={text}>
            We review every application carefully — looking at the quality
            of the work, the distinctiveness of the craft, and how it fits
            within the Atelier editorial vision.
          </Text>
          <Text style={text}>
            You selected <strong>{craftCategory.replace(/_/g, " ")}</strong> as
            your primary craft. If your work involves multiple disciplines, the
            jury will consider that context.
          </Text>
          <Text style={text}>
            You&apos;ll hear from us at each stage of the review.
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

const body = {
  backgroundColor: "#FAFAF7",
  fontFamily: "Georgia, serif",
  padding: "40px 0",
}

const container = {
  maxWidth: "560px",
  margin: "0 auto",
  padding: "40px",
  backgroundColor: "#FFFFFF",
  border: "1px solid #E8E4DF",
}

const h1: React.CSSProperties = {
  fontSize: "28px",
  fontWeight: "400",
  margin: "0 0 8px",
  color: "#1A1A1A",
}

const hr = {
  borderColor: "#E8E4DF",
  margin: "24px 0",
}

const text = {
  fontSize: "16px",
  lineHeight: "1.6",
  color: "#1A1A1A",
  margin: "0 0 16px",
}

const footer = {
  fontSize: "12px",
  color: "#9E9A95",
  margin: "0",
}
