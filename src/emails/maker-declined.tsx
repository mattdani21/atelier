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

interface MakerDeclinedProps {
  makerName: string
  reason?: string
}

export function MakerDeclinedEmail({
  makerName = "Maker",
  reason,
}: MakerDeclinedProps) {
  return (
    <Html>
      <Head />
      <Preview>An update on your Atelier application</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Atelier</Heading>
          <Hr style={hr} />
          <Text style={text}>Dear {makerName},</Text>
          <Text style={text}>
            Thank you for applying to Atelier. After careful review, the
            jury has decided not to admit your work to the platform at this
            time.
          </Text>
          {reason && (
            <Text style={text}>
              <strong>From the jury:</strong> {reason}
            </Text>
          )}
          <Text style={text}>
            Atelier maintains a deliberately small, curated catalogue.
            This means we decline more applications than we accept — it
            is not a reflection on the quality of your craft, but on how
            it fits within the current editorial vision.
          </Text>
          <Text style={text}>
            You are welcome to apply again in six months. In the
            meantime, we encourage you to continue developing your body of
            work and documentation of your process.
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
