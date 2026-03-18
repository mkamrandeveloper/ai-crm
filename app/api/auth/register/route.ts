// POST /api/auth/register — Create user + org (new tenant)
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { sanitizeString } from '@/lib/api-helpers'

const schema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  orgName: z.string().min(2).max(100),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, email, password, orgName } = schema.parse(body)

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 })
    }

    const slug = sanitizeString(orgName)
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      + '-' + Date.now()

    const hashedPassword = await bcrypt.hash(password, 12)

    const org = await prisma.organization.create({
      data: {
        name: sanitizeString(orgName),
        slug,
        settings: { whatsappProvider: 'mock', scoreThresholds: { hot: 70, warm: 40 } },
        users: {
          create: {
            name: sanitizeString(name),
            email: email.toLowerCase(),
            password: hashedPassword,
            role: 'owner',
          },
        },
        // Create default workflow for every new org
        workflows: {
          create: [
            {
              name: 'Default: Auto-Qualify New Leads',
              description: 'Automatically qualify every new lead via AI',
              trigger: 'ON_LEAD_CREATED',
              conditions: [],
              actions: [
                { type: 'QUALIFY_LEAD', config: {}, delay: 0 },
                { type: 'SEND_EMAIL', config: { template: 'warm_lead_welcome' }, delay: 300000 },
              ],
              isActive: true,
            },
          ],
        },
      },
    })

    return NextResponse.json({ success: true, orgId: org.id }, { status: 201 })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: err.errors }, { status: 400 })
    }
    console.error('[Register]', err)
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 })
  }
}
