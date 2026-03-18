// ============================================================
// GET /api/leads  — Org-scoped lead list with filters
// POST /api/leads — Create new lead, trigger workflow
// ============================================================
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, isAuthContext, handleError, sanitizeString } from '@/lib/api-helpers'
import { runWorkflows } from '@/lib/workflow-engine'
import { z } from 'zod'

const createLeadSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  source: z.enum(['manual', 'webhook', 'whatsapp', 'web_form', 'referral']).default('manual'),
  status: z.enum(['new', 'contacted', 'qualified', 'converted', 'lost']).default('new'),
  notes: z.string().max(5000).optional().nullable(),
  metadata: z.record(z.any()).optional(),
})

// ── GET /api/leads ─────────────────────────────────────────
export async function GET(req: NextRequest) {
  const ctx = await requireAuth(req)
  if (!isAuthContext(ctx)) return ctx

  try {
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const source = searchParams.get('source')
    const category = searchParams.get('category')
    const minScore = searchParams.get('minScore')
    const maxScore = searchParams.get('maxScore')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') ?? '1')
    const pageSize = Math.min(parseInt(searchParams.get('pageSize') ?? searchParams.get('limit') ?? '50'), 100)
    const skip = (page - 1) * pageSize

    // ALL queries MUST include orgId — tenant isolation at query level
    const where: any = { orgId: ctx.orgId }
    if (status) where.status = status
    if (source) where.source = source
    if (category) where.category = category
    if (minScore) where.score = { ...where.score, gte: parseInt(minScore) }
    if (maxScore) where.score = { ...where.score, lte: parseInt(maxScore) }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: {
          _count: { select: { activities: true, messageLogs: true } },
        },
      }),
      prisma.lead.count({ where }),
    ])

    return NextResponse.json({
      success: true,
      data: {
        items: leads,
        total,
        page,
        pageSize,
        hasMore: skip + pageSize < total,
      },
    })
  } catch (err) {
    return handleError(err)
  }
}

// ── POST /api/leads ────────────────────────────────────────
export async function POST(req: NextRequest) {
  const ctx = await requireAuth(req)
  if (!isAuthContext(ctx)) return ctx

  try {
    const body = await req.json()
    const data = createLeadSchema.parse(body)

    // Sanitize text fields
    const lead = await prisma.lead.create({
      data: {
        orgId: ctx.orgId, // ALWAYS from session, never from request body
        name: sanitizeString(data.name),
        email: data.email?.toLowerCase() ?? null,
        phone: data.phone ?? null,
        source: data.source,
        status: data.status,
        notes: data.notes ? sanitizeString(data.notes) : null,
        metadata: data.metadata ?? {},
      },
    })

    // Log creation activity (org-scoped)
    await prisma.activity.create({
      data: {
        orgId: ctx.orgId,
        leadId: lead.id,
        type: 'lead_created',
        data: { source: lead.source, createdBy: ctx.userId },
      },
    })

    // Trigger workflow engine (non-blocking)
    runWorkflows(lead, 'ON_LEAD_CREATED').catch(console.error)

    return NextResponse.json({ success: true, data: lead }, { status: 201 })
  } catch (err) {
    return handleError(err)
  }
}
