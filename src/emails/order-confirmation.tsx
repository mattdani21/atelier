import {
  Html, Head, Preview, Body, Container, Heading, Text, Hr, Link,
} from "@react-email/components"

interface OrderConfirmationProps {
  collectorName?: string
  orderId: string
  orderUrl: string
  items: { title: string; makerName: string; price: string; leadTime: string }[]
  total: string
}

export function OrderConfirmationEmail({
  collectorName = "Collector",
  orderId,
  orderUrl,
  items,
  total,
}: OrderConfirmationProps) {
  return (
    <Html>
      <Head />
      <Preview>Your Atelier order has been confirmed — {orderId.slice(-8).toUpperCase()}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Atelier</Heading>
          <Hr style={hr} />
          <Text style={text}>Dear {collectorName},</Text>
          <Text style={text}>
            Your order has been confirmed. The maker{items.length > 1 ? "s have" : " has"} been
            notified and will begin work on your piece{items.length > 1 ? "s" : ""}.
          </Text>

          <Text style={text}>
            <strong>Order {orderId.slice(-8).toUpperCase()}</strong>
          </Text>

          {items.map((item, i) => (
            <Text key={i} style={itemText}>
              {item.title} — by {item.makerName}<br />
              {item.price} · {item.leadTime}
            </Text>
          ))}

          <Text style={text}>
            <strong>Total: {total}</strong>
          </Text>

          <Link href={orderUrl} style={button}>
            View your order
          </Link>

          <Text style={text}>
            For made-to-order pieces, the maker will share progress updates
            through the platform. You can track your order at any time.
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
const itemText = { fontSize: "14px", lineHeight: "1.5", color: "#6B6762", margin: "0 0 8px", paddingLeft: "12px", borderLeft: "2px solid #E8E4DF" }
const button = { display: "inline-block", padding: "14px 28px", backgroundColor: "#1A1A1A", color: "#FAFAF7", textDecoration: "none", fontSize: "14px", letterSpacing: "0.05em", textTransform: "uppercase" as const, margin: "8px 0 24px" }
const footer = { fontSize: "12px", color: "#9E9A95", margin: "0" }
