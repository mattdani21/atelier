import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Heading,
  Text,
  Hr,
  Link,
} from "@react-email/components"

interface MakerAdmittedProps {
  makerName: string
  dashboardUrl: string
}

export function MakerAdmittedEmail({
  makerName = "Maker",
  dashboardUrl = "http://localhost:3000/dashboard",
}: MakerAdmittedProps) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to Atelier — your application has been accepted</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Atelier</Heading>
          <Hr style={hr} />
          <Text style={text}>Dear {makerName},</Text>
          <Text style={text}>
            We are pleased to let you know that your application to sell on
            Atelier has been accepted. The jury was impressed with your work
            and believes it belongs here.
          </Text>
          <Text style={text}>
            Your next step is to complete your atelier setup:
          </Text>
          <Text style={text}>
            &bull; Write your maker story and biography<br />
            &bull; Upload a portrait and workshop photographs<br />
            &bull; Set up payments through Stripe Connect<br />
            &bull; Publish your first works
          </Text>
          <Link href={dashboardUrl} style={button}>
            Go to your dashboard
          </Link>
          <Text style={text}>
            Once your profile and first works are published, you&apos;ll appear
            in the Atelier directory and be visible to collectors.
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

const button = {
  display: "inline-block",
  padding: "14px 28px",
  backgroundColor: "#1A1A1A",
  color: "#FAFAF7",
  textDecoration: "none",
  fontSize: "14px",
  letterSpacing: "0.05em",
  textTransform: "uppercase" as const,
  margin: "8px 0 24px",
}

const footer = {
  fontSize: "12px",
  color: "#9E9A95",
  margin: "0",
}
