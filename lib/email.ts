// ============================================================
// Email Service — Nodemailer with template support
// ============================================================
import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT ?? '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export interface EmailOptions {
  to: string
  subject: string
  html: string
  from?: string
}

export interface EmailResult {
  success: boolean
  messageId?: string
  error?: string
}

// ── Email Templates ────────────────────────────────────────
const templates: Record<string, (vars: Record<string, string>) => { subject: string; html: string }> = {
  hot_lead_welcome: (v) => ({
    subject: `🔥 Priority: We're ready to help, ${v.name}!`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2 style="color:#dc2626">You're on our priority list, ${v.name}!</h2>
        <p>We can see you're serious about moving forward. A dedicated specialist will contact you within the <strong>next hour</strong>.</p>
        <p>In the meantime, feel free to reply to this email with any questions.</p>
        <hr/>
        <p style="color:#6b7280;font-size:12px">This message was sent by ${v.orgName}</p>
      </div>`,
  }),

  warm_lead_welcome: (v) => ({
    subject: `Welcome, ${v.name} — Here's what we can do for you`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2>Hi ${v.name}, thanks for reaching out!</h2>
        <p>We've received your inquiry and our team is reviewing your needs.</p>
        <p>We'll send you tailored information within the next <strong>24 hours</strong>.</p>
        <hr/>
        <p style="color:#6b7280;font-size:12px">Sent by ${v.orgName}</p>
      </div>`,
  }),

  cold_lead_reengagement: (v) => ({
    subject: `${v.name}, still thinking it over? We can help`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2>Still exploring your options, ${v.name}?</h2>
        <p>We noticed you've shown interest before. We'd love to answer any questions and see if we're a good fit.</p>
        <p>No pressure — just hit reply and let us know what you're looking for.</p>
        <hr/>
        <p style="color:#6b7280;font-size:12px">Sent by ${v.orgName}</p>
      </div>`,
  }),

  property_welcome: (v) => ({
    subject: `Your property inquiry — next steps, ${v.name}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2>Thanks for your inquiry, ${v.name}!</h2>
        <p>We've received your property inquiry and a specialist will reach out within <strong>2 business hours</strong>.</p>
        <p>We look forward to helping you find your perfect property.</p>
        <hr/>
        <p style="color:#6b7280;font-size:12px">Sent by ${v.orgName}</p>
      </div>`,
  }),

  custom: (v) => ({
    subject: v.subject ?? 'Message from our team',
    html: v.html ?? `<p>${v.body}</p>`,
  }),
}

// ── Send Functions ─────────────────────────────────────────
export async function sendEmail(opts: EmailOptions): Promise<EmailResult> {
  // In dev without SMTP configured, log to console
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log('[Email:Mock] ─────────────────────────────────')
    console.log(`  To:      ${opts.to}`)
    console.log(`  Subject: ${opts.subject}`)
    console.log(`  From:    ${opts.from ?? process.env.EMAIL_FROM ?? 'noreply@crm.local'}`)
    console.log('[Email:Mock] ─────────────────────────────────')
    return { success: true, messageId: `mock_${Date.now()}` }
  }

  try {
    const info = await transporter.sendMail({
      from: opts.from ?? process.env.EMAIL_FROM ?? 'CRM System <noreply@crm.com>',
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
    })
    return { success: true, messageId: info.messageId }
  } catch (err: any) {
    console.error('[Email] Error:', err.message)
    return { success: false, error: err.message }
  }
}

export async function sendTemplateEmail(
  templateKey: string,
  to: string,
  variables: Record<string, string>
): Promise<EmailResult> {
  const template = templates[templateKey] ?? templates.custom
  const { subject, html } = template(variables)
  return sendEmail({ to, subject, html })
}
