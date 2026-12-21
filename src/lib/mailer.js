import nodemailer from "nodemailer"

export const sendEmail = async ({ to, subject, text }) => {
  if (!to) return { sent: false, skipped: true }

  if (!process.env.SMTP_HOST) {
    console.log("\n--- EMAIL NOTIFICATION MOCK ---")
    console.log(`To: ${to}\nSubject: ${subject}\nText:\n${text}`)
    console.log("-------------------------------\n")
    return { sent: true, mocked: true }
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587", 10),
      auth: process.env.SMTP_USER
        ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          }
        : undefined,
    })

    await transporter.sendMail({
      from: process.env.SMTP_FROM || '"HRMS Notifications" <noreply@hrms.com>',
      to,
      subject,
      text,
    })

    return { sent: true, mocked: false }
  } catch (error) {
    console.error("Failed to send email notification:", error)
    return { sent: false, error: error.message }
  }
}
