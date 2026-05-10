import { Resend } from "resend"
import { logger } from "@/lib/logger"

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null

type EmailPayload = {
  to: string
  subject: string
  react: React.ReactElement
}

/**
 * Send a transactional email via Resend.
 * Falls back to structured logging when RESEND_API_KEY is not configured.
 * Returns the Resend response or null in dev mode.
 */
export async function sendEmail({ to, subject, react }: EmailPayload) {
  if (!resend) {
    logger.info("Email not sent (no RESEND_API_KEY)", { to, subject })
    return null
  }

  try {
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM || "Atelier <noreply@atelier.yourdomain.com>",
      to,
      subject,
      react,
    })

    if (error) {
      logger.error("Resend send failed", { error: String(error), to, subject })
      return null
    }

    logger.info("Email sent", { to, subject, resendId: data?.id })
    return data
  } catch (e) {
    logger.error("Resend exception", { error: String(e), to, subject })
    return null
  }
}
