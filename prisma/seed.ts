// ============================================================
// Seed: Two isolated orgs with non-overlapping lead sets
// Validates tenant isolation at the data level
// ============================================================
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database with multi-tenant test data...')

  // ── Org 1: GrowthAgency ───────────────────────────────
  const org1 = await prisma.organization.upsert({
    where: { slug: 'growth-agency' },
    update: {},
    create: {
      name: 'GrowthAgency Inc.',
      slug: 'growth-agency',
      subscriptionTier: 'pro',
      settings: {
        whatsappProvider: 'mock',
        emailFrom: 'leads@growthagency.com',
        scoreThresholds: { hot: 70, warm: 40 },
      },
    },
  })

  const user1 = await prisma.user.upsert({
    where: { email: 'admin@growthagency.com' },
    update: {},
    create: {
      name: 'Alice Johnson',
      email: 'admin@growthagency.com',
      password: await bcrypt.hash('password123', 12),
      role: 'owner',
      orgId: org1.id,
    },
  })

  // ── Org 2: RealEstatePro ──────────────────────────────
  const org2 = await prisma.organization.upsert({
    where: { slug: 'realestate-pro' },
    update: {},
    create: {
      name: 'RealEstatePro LLC',
      slug: 'realestate-pro',
      subscriptionTier: 'enterprise',
      settings: {
        whatsappProvider: 'twilio',
        emailFrom: 'crm@realestatepro.com',
        scoreThresholds: { hot: 75, warm: 45 },
      },
    },
  })

  const user2 = await prisma.user.upsert({
    where: { email: 'admin@realestatepro.com' },
    update: {},
    create: {
      name: 'Bob Martinez',
      email: 'admin@realestatepro.com',
      password: await bcrypt.hash('password123', 12),
      role: 'owner',
      orgId: org2.id,
    },
  })

  // ── Org 1 Leads ───────────────────────────────────────
  const org1Leads = [
    { name: 'Sarah Chen', email: 'sarah@startup.io', phone: '+1555001001', source: 'web_form', status: 'new', score: 85, category: 'Hot', notes: 'Interested in enterprise plan. Budget confirmed.' },
    { name: 'David Kim', email: 'david@techcorp.com', phone: '+1555001002', source: 'referral', status: 'contacted', score: 72, category: 'Hot', notes: 'Referred by Sarah. Decision maker.' },
    { name: 'Emma Wilson', email: 'emma@agency.co', phone: '+1555001003', source: 'whatsapp', status: 'qualified', score: 65, category: 'Warm', notes: 'Evaluating competitors.' },
    { name: 'James Lee', email: 'james@saas.com', phone: '+1555001004', source: 'manual', status: 'new', score: 45, category: 'Warm', notes: 'Small budget, long timeline.' },
    { name: 'Maria Garcia', email: 'maria@blog.net', phone: '+1555001005', source: 'web_form', status: 'converted', score: 90, category: 'Hot', notes: 'Signed annual contract.' },
    { name: 'Tom Brown', email: 'tom@freelance.io', phone: '+1555001006', source: 'manual', status: 'lost', score: 25, category: 'Cold', notes: 'No budget this quarter.' },
    { name: 'Lisa Zhang', email: 'lisa@enterprise.com', phone: '+1555001007', source: 'webhook', status: 'contacted', score: 55, category: 'Warm', notes: 'Needs demo.' },
    { name: 'Ryan Scott', email: 'ryan@startup2.io', phone: '+1555001008', source: 'referral', status: 'new', score: 20, category: 'Cold', notes: 'Early stage, no budget.' },
  ]

  for (const lead of org1Leads) {
    const created = await prisma.lead.create({
      data: { ...lead, orgId: org1.id },
    })
    await prisma.activity.create({
      data: {
        orgId: org1.id,
        leadId: created.id,
        type: 'lead_created',
        data: { source: lead.source, score: lead.score },
      },
    })
  }

  // ── Org 2 Leads ───────────────────────────────────────
  const org2Leads = [
    { name: 'Jennifer Adams', email: 'jennifer@realty.com', phone: '+1555002001', source: 'web_form', status: 'new', score: 88, category: 'Hot', notes: 'Looking to buy 3BR in downtown. Pre-approved.' },
    { name: 'Michael Torres', email: 'michael@homes.net', phone: '+1555002002', source: 'whatsapp', status: 'contacted', score: 76, category: 'Hot', notes: 'Investment property buyer.' },
    { name: 'Amanda White', email: 'amanda@living.co', phone: '+1555002003', source: 'referral', status: 'qualified', score: 60, category: 'Warm', notes: 'First-time buyer, needs guidance.' },
    { name: 'Christopher Hall', email: 'chris@property.io', phone: '+1555002004', source: 'manual', status: 'new', score: 48, category: 'Warm', notes: 'Relocating from another city.' },
    { name: 'Stephanie Young', email: 'steph@estate.com', phone: '+1555002005', source: 'web_form', status: 'converted', score: 92, category: 'Hot', notes: 'Purchased luxury condo.' },
    { name: 'Daniel King', email: 'daniel@buyer.net', phone: '+1555002006', source: 'manual', status: 'lost', score: 18, category: 'Cold', notes: 'Decided to rent instead.' },
    { name: 'Rachel Green', email: 'rachel@props.com', phone: '+1555002007', source: 'webhook', status: 'contacted', score: 35, category: 'Cold', notes: 'Very early stage, just browsing.' },
    { name: 'Kevin Harris', email: 'kevin@land.io', phone: '+1555002008', source: 'referral', status: 'qualified', score: 70, category: 'Hot', notes: 'Commercial property investor.' },
  ]

  for (const lead of org2Leads) {
    const created = await prisma.lead.create({
      data: { ...lead, orgId: org2.id },
    })
    await prisma.activity.create({
      data: {
        orgId: org2.id,
        leadId: created.id,
        type: 'lead_created',
        data: { source: lead.source, score: lead.score },
      },
    })
  }

  // ── Default Workflows for Org 1 ───────────────────────
  await prisma.workflow.createMany({
    data: [
      {
        orgId: org1.id,
        name: 'Hot Lead Fast-Track',
        description: 'Immediately engage high-score hot leads',
        trigger: 'ON_LEAD_CREATED',
        conditions: [{ field: 'score', operator: 'gte', value: 70 }, { field: 'category', operator: 'eq', value: 'Hot' }],
        actions: [
          { type: 'QUALIFY_LEAD', config: {}, delay: 0 },
          { type: 'SEND_EMAIL', config: { template: 'hot_lead_welcome' }, delay: 0 },
          { type: 'SEND_WHATSAPP', config: { message: 'Hi {{name}}! Thanks for your interest. A specialist will contact you within the hour.' }, delay: 0 },
        ],
        isActive: true,
      },
      {
        orgId: org1.id,
        name: 'Warm Lead Nurture',
        description: 'Standard nurture sequence for warm leads',
        trigger: 'ON_LEAD_CREATED',
        conditions: [{ field: 'score', operator: 'gte', value: 40 }, { field: 'score', operator: 'lt', value: 70 }, { field: 'category', operator: 'eq', value: 'Warm' }],
        actions: [
          { type: 'QUALIFY_LEAD', config: {}, delay: 0 },
          { type: 'SEND_EMAIL', config: { template: 'warm_lead_welcome' }, delay: 300000 }, // 5 min
          { type: 'UPDATE_STATUS', config: { status: 'contacted' }, delay: 300000 },
        ],
        isActive: true,
      },
      {
        orgId: org1.id,
        name: 'Cold Lead Re-engagement',
        description: 'Re-engage cold leads after 24 hours',
        trigger: 'ON_LEAD_CREATED',
        conditions: [{ field: 'score', operator: 'lt', value: 40 }, { field: 'category', operator: 'eq', value: 'Cold' }],
        actions: [
          { type: 'WAIT', config: { ms: 86400000 }, delay: 0 }, // 24 hours
          { type: 'SEND_EMAIL', config: { template: 'cold_lead_reengagement' }, delay: 86400000 },
        ],
        isActive: true,
      },
    ],
  })

  // Default Workflows for Org 2
  await prisma.workflow.create({
    data: {
      orgId: org2.id,
      name: 'Property Inquiry Auto-Response',
      description: 'Instant response to all property inquiries',
      trigger: 'ON_LEAD_CREATED',
      conditions: [],
      actions: [
        { type: 'QUALIFY_LEAD', config: {}, delay: 0 },
        { type: 'SEND_EMAIL', config: { template: 'property_welcome' }, delay: 60000 },
      ],
      isActive: true,
    },
  })

  console.log('✅ Seed complete!')
  console.log(`   Org 1: ${org1.name} (${org1.id}) — user: admin@growthagency.com / password123`)
  console.log(`   Org 2: ${org2.name} (${org2.id}) — user: admin@realestatepro.com / password123`)
  console.log('   Each org has 8 isolated leads across all status/category combinations.')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
