import {
  Html, Head, Preview, Body, Container, Heading, Text, Hr, Link,
} from "@react-email/components"

interface RefundIssuedProps {
  collectorName?: string
  orderId: string
  orderUrl: string
  refundAmount: string
  reason: string
  isPartial?: boolean
}

export function RefundIssuedEmail({
  collectorName = "Collector",
  orderId,
  orderUrl,
  refundAmount,
  reason,
  isPartial = false,
}: RefundIssuedProps) {
  return (
    <Html>
      <Head />
      <Preview>
        {isPartial ? "Partial" : "Full"} refund of {refundAmount} processed — Order{" "}
        {orderId.slice(-8).toUpperCase()}
      </Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Atelier</Heading>
          <Hr style={hr} />
          <Text style={text}>Dear {collectorName},</Text>
          <Text style={text}>
            A {isPartial ? "partial " : ""}refund of{" "}
            <strong>{refundAmount}</strong> has been processed for order{" "}
            <strong>{orderId.slice(-8).toUpperCase()}</strong>.
          </Text>

          <div style={reasonBox}>
            <Text style={reasonTitle}>Reason</Text>
            <Text style={reasonText}>{reason}</Text>
          </div>

          {isPartial && (
            <Text style={text}>
              This is a partial refund. The remaining items in your order are
              unaffected and the maker will continue work as scheduled.
            </Text>
          )}

          <Link href={orderUrl} style={button}>
            View order details
          </Link>

          <Text style={text}>
            Refunds typically appear on your payment method within 5–10 business
            days, depending on your bank.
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
const reasonBox = { padding: "16px 20px", backgroundColor: "#FFF8F0", borderLeft: "2px solid #C5A572", marginBottom: "24px" }
const reasonTitle = { fontSize: "12px", color: "#9E9A95", textTransform: "uppercase" as const, letterSpacing: "0.08em", margin: "0 0 8px" }
const reasonText = { fontSize: "14px", color: "#59554B", margin: "0", fontStyle: "italic" }
const button = { display: "inline-block", padding: "14px 28px", backgroundColor: "#1A1A1A", color: "#FAFAF7", textDecoration: "none", fontSize: "14px", letterSpacing: "0.05em", textTransform: "uppercase" as const, margin: "8px 0 24px" }
const footer = { fontSize: "12px", color: "#9E9A95", margin: "0" }
