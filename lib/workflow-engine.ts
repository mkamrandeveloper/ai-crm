// ============================================================
// Workflow Engine — n8n-style internal automation
// Triggers: ON_LEAD_CREATED | ON_LEAD_UPDATED | ON_SCORE_CHANGED
// Actions: QUALIFY_LEAD | SEND_EMAIL | SEND_WHATSAPP | WAIT | UPDATE_STATUS
// All execution is org-scoped
// ============================================================
import { prisma } from '@/lib/prisma'
import { qualifyLead } from '@/lib/ai'
import { sendWhatsAppMessage } from '@/lib/whatsapp'
import { sendTemplateEmail } from '@/lib/email'
import type { Lead, Workflow } from '@prisma/client'

export type TriggerEvent = 'ON_LEAD_CREATED' | 'ON_LEAD_UPDATED' | 'ON_SCORE_CHANGED'

interface WorkflowCondition {
  field: string
  operator: 'eq' | 'neq' | 'gte' | 'lte' | 'gt' | 'lt' | 'contains'
  value: any
}

interface WorkflowAction {
  type: 'QUALIFY_LEAD' | 'SEND_EMAIL' | 'SEND_WHATSAPP' | 'WAIT' | 'UPDATE_STATUS'
  config: Record<string, any>
  delay: number // ms
}

// ── Evaluate a single condition against a lead ─────────────
function evaluateCondition(lead: Lead, condition: WorkflowCondition): boolean {
  const value = (lead as any)[condition.field]
  switch (condition.operator) {
    case 'eq':       return value == condition.value
    case 'neq':      return value != condition.value
    case 'gte':      return Number(value) >= Number(condition.value)
    case 'lte':      return Number(value) <= Number(condition.value)
    case 'gt':       return Number(value) > Number(condition.value)
    case 'lt':       return Number(value) < Number(condition.value)
    case 'contains': return String(value).toLowerCase().includes(String(condition.value).toLowerCase())
    default:         return false
  }
}

// ── Check if a workflow's conditions match a lead ──────────
function workflowMatches(workflow: Workflow, lead: Lead): boolean {
  const conditions = workflow.conditions as unknown as WorkflowCondition[]
  if (!conditions || conditions.length === 0) return true
  return conditions.every((c) => evaluateCondition(lead, c))
}

// ── Execute a single action ────────────────────────────────
async function executeAction(
  action: WorkflowAction,
  lead: Lead,
  orgName: string
): Promise<void> {
  const { type, config } = action

  switch (type) {
    case 'QUALIFY_LEAD': {
      console.log(`[Workflow] QUALIFY_LEAD for lead ${lead.id}`)
      const result = await qualifyLead({
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        source: lead.source,
        notes: lead.notes,
        metadata: lead.metadata as any,
      })

      await prisma.lead.update({
        where: { id: lead.id },
        data: { score: result.score, category: result.category, notes: result.summary },
      })

      await prisma.activity.create({
        data: {
          orgId: lead.orgId,
          leadId: lead.id,
          type: 'ai_qualified',
          data: { score: result.score, category: result.category, summary: result.summary },
        },
      })
      break
    }

    case 'SEND_EMAIL': {
      const template = config.template ?? 'custom'
      const to = lead.email
      if (!to) { console.warn(`[Workflow] SEND_EMAIL skipped: no email for lead ${lead.id}`); break }

      console.log(`[Workflow] SEND_EMAIL template=${template} to=${to}`)
      const result = await sendTemplateEmail(template, to, {
        name: lead.name,
        orgName,
        subject: config.subject,
        html: config.html,
        body: config.body,
      })

      await prisma.messageLog.create({
        data: {
          orgId: lead.orgId,
          leadId: lead.id,
          channel: 'email',
          provider: 'nodemailer',
          recipient: to,
          subject: config.subject ?? template,
          body: config.html ?? template,
          status: result.success ? 'sent' : 'failed',
          metadata: { template, messageId: result.messageId, error: result.error },
        },
      })
      break
    }

    case 'SEND_WHATSAPP': {
      const to = lead.phone
      if (!to) { console.warn(`[Workflow] SEND_WHATSAPP skipped: no phone for lead ${lead.id}`); break }

      // Interpolate {{name}} in message
      const body = (config.message ?? 'Hello from the team!').replace(/\{\{name\}\}/g, lead.name)
      console.log(`[Workflow] SEND_WHATSAPP to=${to}`)
      const result = await sendWhatsAppMessage({ to, body })

      await prisma.messageLog.create({
        data: {
          orgId: lead.orgId,
          leadId: lead.id,
          channel: 'whatsapp',
          provider: result.provider,
          recipient: to,
          body,
          status: result.success ? 'sent' : 'failed',
          metadata: { messageId: result.messageId, error: result.error },
        },
      })
      break
    }

    case 'UPDATE_STATUS': {
      const status = config.status
      if (!status) break
      console.log(`[Workflow] UPDATE_STATUS lead=${lead.id} status=${status}`)
      await prisma.lead.update({ where: { id: lead.id }, data: { status } })
      await prisma.activity.create({
        data: {
          orgId: lead.orgId,
          leadId: lead.id,
          type: 'status_changed',
          data: { status, source: 'workflow' },
        },
      })
      break
    }

    case 'WAIT': {
      // In a real system this would use a job queue (Bull, Inngest, etc.)
      // Here we simulate with setTimeout for short delays in non-serverless contexts
      const ms = config.ms ?? 0
      console.log(`[Workflow] WAIT ${ms}ms`)
      if (ms > 0 && ms <= 60000) {
        await new Promise((r) => setTimeout(r, ms))
      }
      break
    }

    default:
      console.warn(`[Workflow] Unknown action type: ${type}`)
  }
}

// ── Main: Run all matching workflows for a lead/trigger ────
export async function runWorkflows(
  lead: Lead,
  trigger: TriggerEvent
): Promise<void> {
  try {
    const org = await prisma.organization.findUnique({ where: { id: lead.orgId } })
    if (!org) return

    const workflows = await prisma.workflow.findMany({
      where: { orgId: lead.orgId, trigger, isActive: true },
    })

    console.log(`[Workflow] Running ${workflows.length} workflows for trigger=${trigger} lead=${lead.id}`)

    for (const workflow of workflows) {
      if (!workflowMatches(workflow, lead)) {
        console.log(`[Workflow] "${workflow.name}" conditions not met — skipping`)
        continue
      }

      console.log(`[Workflow] Executing "${workflow.name}"`)
      const actions = workflow.actions as unknown as WorkflowAction[]

      for (const action of actions) {
        if (action.delay && action.delay > 60000) {
          // Long delays: schedule asynchronously (fire-and-forget with setTimeout)
          setTimeout(async () => {
            const freshLead = await prisma.lead.findUnique({ where: { id: lead.id } })
            if (freshLead) await executeAction(action, freshLead, org.name)
          }, action.delay)
        } else {
          await executeAction(action, lead, org.name)
        }
      }
    }
  } catch (err) {
    console.error('[Workflow] Engine error:', err)
  }
}
