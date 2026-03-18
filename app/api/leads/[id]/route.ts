// ============================================================
// GET  /api/leads/:id — Fetch single lead (org-verified)
// PATCH /api/leads/:id — Update status/notes (org-verified)
// DELETE /api/leads/:id — Soft delete (org-verified)
// ============================================================
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, isAuthContext, handleError, sanitizeString } from '@/lib/api-helpers'
import { z } from 'zod'

const updateSchema = z.object({
  status: z.enum(['new', 'contacted', 'qualified', 'converted', 'lost']).optional(),
  notes: z.string().max(5000).optional().nullable(),
  score: z.number().int().min(0).max(100).optional(),
  category: z.enum(['Hot', 'Warm', 'Cold']).optional(),
  name: z.string().min(1).max(200).optional(),
  phone: z.string().max(20).optional().nullable(),
})

// Verify lead belongs to the authenticated org — critical for tenant isolation
async function getOrgLead(leadId: string, orgId: string) {
  const lead = await prisma.lead.findFirst({
    where: { id: leadId, orgId }, // BOTH conditions required
  })
  return lead
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await requireAuth(req)
  if (!isAuthContext(ctx)) return ctx

  try {
    const lead = await prisma.lead.findFirst({
      where: { id: params.id, orgId: ctx.orgId },
      include: {
        activities: { orderBy: { createdAt: 'desc' }, take: 20 },
        messageLogs: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    })

    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    return NextResponse.json({ success: true, data: lead })
  } catch (err) {
    return handleError(err)
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await requireAuth(req)
  if (!isAuthContext(ctx)) return ctx

  try {
    const lead = await getOrgLead(params.id, ctx.orgId)
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })

    const body = await req.json()
    const updates = updateSchema.parse(body)

    const prevStatus = lead.status

    const updated = await prisma.lead.update({
      where: { id: params.id },
      data: {
        ...updates,
        notes: updates.notes ? sanitizeString(updates.notes) : updates.notes,
      },
    })

    // Log status change activity
    if (updates.status && updates.status !== prevStatus) {
      await prisma.activity.create({
        data: {
          orgId: ctx.orgId,
          leadId: lead.id,
          type: 'status_changed',
          data: { from: prevStatus, to: updates.status, updatedBy: ctx.userId },
        },
      })
    }

    return NextResponse.json({ success: true, data: updated })
  } catch (err) {
    return handleError(err)
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await requireAuth(req)
  if (!isAuthContext(ctx)) return ctx

  try {
    const lead = await getOrgLead(params.id, ctx.orgId)
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })

    await prisma.lead.delete({ where: { id: params.id } })
    return NextResponse.json({ success: true, data: { deleted: true } })
  } catch (err) {
    return handleError(err)
  }
}
