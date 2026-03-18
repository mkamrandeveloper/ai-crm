// ============================================================
// WhatsApp Provider Abstraction Layer
// Switch providers via WHATSAPP_PROVIDER env var — zero code changes
// Providers: mock | twilio | meta | baileys
// ============================================================

export interface WhatsAppMessage {
  to: string
  body: string
  mediaUrl?: string
}

export interface WhatsAppResult {
  success: boolean
  messageId?: string
  provider: string
  error?: string
}

// ── Interface all providers must implement ─────────────────
interface WhatsAppProvider {
  name: string
  sendMessage(message: WhatsAppMessage): Promise<WhatsAppResult>
}

// ── 1. Mock Provider (dev/test) ───────────────────────────
class MockWhatsAppProvider implements WhatsAppProvider {
  name = 'mock'

  async sendMessage(message: WhatsAppMessage): Promise<WhatsAppResult> {
    const id = `mock_${Date.now()}_${Math.random().toString(36).slice(2)}`
    console.log('[WhatsApp:Mock] ─────────────────────────────────')
    console.log(`  To:      ${message.to}`)
    console.log(`  Body:    ${message.body}`)
    if (message.mediaUrl) console.log(`  Media:   ${message.mediaUrl}`)
    console.log(`  MsgId:   ${id}`)
    console.log('[WhatsApp:Mock] ─────────────────────────────────')
    return { success: true, messageId: id, provider: this.name }
  }
}

// ── 2. Twilio WhatsApp Provider ───────────────────────────
class TwilioWhatsAppProvider implements WhatsAppProvider {
  name = 'twilio'

  async sendMessage(message: WhatsAppMessage): Promise<WhatsAppResult> {
    const accountSid = process.env.TWILIO_ACCOUNT_SID
    const authToken = process.env.TWILIO_AUTH_TOKEN
    const from = process.env.TWILIO_WHATSAPP_FROM ?? 'whatsapp:+14155238886'

    if (!accountSid || !authToken) {
      console.error('[WhatsApp:Twilio] Missing TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN')
      return { success: false, provider: this.name, error: 'Missing Twilio credentials' }
    }

    try {
      // Dynamic import avoids crashing when twilio isn't installed
      const twilio = (await import('twilio')).default
      const client = twilio(accountSid, authToken)

      const to = message.to.startsWith('whatsapp:') ? message.to : `whatsapp:${message.to}`

      const msg = await client.messages.create({
        from,
        to,
        body: message.body,
        ...(message.mediaUrl ? { mediaUrl: [message.mediaUrl] } : {}),
      })

      return { success: true, messageId: msg.sid, provider: this.name }
    } catch (err: any) {
      console.error('[WhatsApp:Twilio] Error:', err.message)
      return { success: false, provider: this.name, error: err.message }
    }
  }
}

// ── 3. Meta Cloud API Provider ────────────────────────────
class MetaCloudWhatsAppProvider implements WhatsAppProvider {
  name = 'meta'

  async sendMessage(message: WhatsAppMessage): Promise<WhatsAppResult> {
    const token = process.env.META_WHATSAPP_TOKEN
    const phoneNumberId = process.env.META_PHONE_NUMBER_ID
    const version = process.env.META_API_VERSION ?? 'v21.0'

    if (!token || !phoneNumberId) {
      return { success: false, provider: this.name, error: 'Missing Meta WhatsApp credentials' }
    }

    try {
      const url = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`
      const to = message.to.replace(/\D/g, '') // strip non-digits

      const body = JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: message.body },
      })

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body,
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err?.error?.message ?? `HTTP ${res.status}`)
      }

      const data = await res.json()
      const messageId = data?.messages?.[0]?.id
      return { success: true, messageId, provider: this.name }
    } catch (err: any) {
      console.error('[WhatsApp:Meta] Error:', err.message)
      return { success: false, provider: this.name, error: err.message }
    }
  }
}

// ── 4. Baileys Provider (self-hosted, QR-code session) ─────
class BaileysWhatsAppProvider implements WhatsAppProvider {
  name = 'baileys'

  async sendMessage(message: WhatsAppMessage): Promise<WhatsAppResult> {
    try {
      const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = await import('@whiskeysockets/baileys')
      const path = require('path')
      const sessionPath = process.env.BAILEYS_SESSION_PATH ?? './baileys-session'
      const absoluteSession = path.resolve(sessionPath)

      const { state, saveCreds } = await useMultiFileAuthState(absoluteSession)

      const sock = makeWASocket({ auth: state, printQRInTerminal: true })
      sock.ev.on('creds.update', saveCreds)

      // Format JID
      const jid = message.to.replace(/\D/g, '') + '@s.whatsapp.net'

      await new Promise<void>((resolve, reject) => {
        sock.ev.on('connection.update', ({ connection, lastDisconnect }: { connection: string; lastDisconnect?: any }) => {
          if (connection === 'open') resolve()
          if (connection === 'close') reject(new Error('Baileys connection closed'))
        })
        // Timeout after 30s
        setTimeout(() => reject(new Error('Baileys connection timeout')), 30000)
      })

      const result = await sock.sendMessage(jid, { text: message.body })
      await sock.end(undefined)

      return { success: true, messageId: result?.key?.id, provider: this.name }
    } catch (err: any) {
      console.error('[WhatsApp:Baileys] Error:', err.message)
      return { success: false, provider: this.name, error: err.message }
    }
  }
}

// ── Provider Factory ──────────────────────────────────────
function createProvider(): WhatsAppProvider {
  const providerName = (process.env.WHATSAPP_PROVIDER ?? 'mock').toLowerCase()
  switch (providerName) {
    case 'twilio':  return new TwilioWhatsAppProvider()
    case 'meta':    return new MetaCloudWhatsAppProvider()
    case 'baileys': return new BaileysWhatsAppProvider()
    case 'mock':
    default:        return new MockWhatsAppProvider()
  }
}

// ── Public API ────────────────────────────────────────────
const provider = createProvider()

export async function sendWhatsAppMessage(message: WhatsAppMessage): Promise<WhatsAppResult> {
  console.log(`[WhatsApp] Using provider: ${provider.name}`)
  return provider.sendMessage(message)
}

export function getActiveProvider(): string {
  return provider.name
}
