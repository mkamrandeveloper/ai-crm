# 📖 LeadFlow CRM — Complete Usage Guide

This guide covers every feature of the LeadFlow CRM platform, how to use them, and configuration details.

---

## Table of Contents

1. [Getting Started](#1-getting-started)
2. [Authentication & Organization](#2-authentication--organization)
3. [Dashboard](#3-dashboard)
4. [Lead Management](#4-lead-management)
5. [Pipeline Board](#5-pipeline-board)
6. [AI Lead Qualification](#6-ai-lead-qualification)
7. [Workflow Automation](#7-workflow-automation)
8. [WhatsApp Integration](#8-whatsapp-integration)
9. [Email Integration](#9-email-integration)
10. [Settings Page](#10-settings-page)
11. [API Reference](#11-api-reference)
12. [Configuration Deep Dive](#12-configuration-deep-dive)
13. [Database Management](#13-database-management)
14. [Troubleshooting](#14-troubleshooting)

---

## 1. Getting Started

### System Requirements
- **Node.js** 18 or higher
- **PostgreSQL** 14+ (local or cloud like Supabase, Neon, Railway)
- **OpenAI API Key** (get one at [platform.openai.com](https://platform.openai.com))

### Installation

```bash
# Clone the repo
git clone https://github.com/<your-username>/ai-crm.git
cd ai-crm

# Install dependencies
npm install --legacy-peer-deps

# Copy environment template
cp .env.example .env.local

# Edit .env.local with your credentials (see Section 12)

# Push database schema
npx prisma db push

# Seed demo data
npx prisma db seed

# Start development server
npm run dev
```

The app will be available at **http://localhost:3000**.

---

## 2. Authentication & Organization

### Login
Navigate to `/login` and use the demo credentials:

| Field | Value |
|-------|-------|
| Email | `admin@leadflow.dev` |
| Password | `admin123` |

### Register New Account
Click **"Create one"** on the login page:
- Enter your name, email, and password
- A new **Organization** is automatically created for you
- You become the **owner** of that organization
- A default "Welcome" workflow is also created

### Multi-Tenancy
- Every user belongs to an **Organization**
- All data (leads, activities, workflows) is fully isolated per organization
- Users can only see/modify their own organization's data
- Roles: `owner`, `admin`, `member`

---

## 3. Dashboard

**Route:** `/dashboard`

The dashboard provides real-time analytics:

### Stats Cards (Top Row)
| Card | Shows |
|------|-------|
| **Total Leads** | Count of all leads in your organization |
| **Qualified Leads** | Leads with status "qualified" |
| **Conversion Rate** | Percentage of qualified leads vs total |
| **Avg Lead Score** | Average AI qualification score (0–100) |

### Charts
- **Lead Trends** (Line Chart) — New leads per day over the past 30 days
- **Leads by Source** (Bar Chart) — Distribution across `manual`, `web_form`, `webhook`, `whatsapp`, `referral`
- **Leads by Status** (Pie Chart) — Breakdown: `new`, `contacted`, `qualified`, `converted`, `lost`
- **Leads by Category** (Donut Chart) — AI categories: `Hot`, `Warm`, `Cold`

### Recent Activity Feed
Shows the latest 10 activities across all leads:
- Lead created, status changed, AI qualified, emails sent, etc.
- Click any item to view the associated lead

---

## 4. Lead Management

**Route:** `/leads`

### Viewing Leads
- Paginated table with 10 leads per page
- Shows: Name, Email, Source, Score (colored badge), Category, Status, Date
- Navigate pages with **Previous / Next** buttons

### Creating a Lead
1. Click **"+ New Lead"** button
2. Fill in the form:
   - **Name** (required)
   - **Email** (optional)
   - **Phone** (optional)
   - **Source**: `manual`, `web_form`, `webhook`, `whatsapp`, `referral`
   - **Status**: `new`, `contacted`, `qualified`, `converted`, `lost`
   - **Notes** (optional)
3. Click **Create Lead**

### Filtering Leads
Use the filter dropdowns above the table:
- **Status Filter** — Show only leads by status
- **Source Filter** — Show only leads by source

### Viewing Lead Details
Click any lead row to open the **detail panel** showing:
- Full lead information
- AI qualification summary (score, category, suggested reply)
- Activity timeline

### AI Qualify from List
Click the **lightning bolt** (⚡) icon on any lead to trigger AI qualification inline.

---

## 5. Pipeline Board

**Route:** `/pipeline`

A **Kanban-style** drag-and-drop board for visual lead management.

### Columns
| Column | Status |
|--------|--------|
| **New** | `new` |
| **Contacted** | `contacted` |
| **Qualified** | `qualified` |
| **Converted** | `converted` |

### Usage
- **Drag** lead cards between columns to change their status
- Status updates are saved automatically via the API
- Each card shows: name, email, score badge, category
- Lead count shown in column headers

---

## 6. AI Lead Qualification

The AI engine uses OpenAI (GPT-4o-mini by default) to analyze leads.

### What It Returns
| Field | Description |
|-------|-------------|
| **Score** | 0–100 numeric quality score |
| **Category** | `Hot` (≥70), `Warm` (40–69), `Cold` (<40) |
| **Summary** | AI-generated analysis of the lead quality |
| **Suggested Reply** | AI-crafted follow-up message for the lead |

### How to Trigger
1. **From Lead List:** Click the ⚡ icon on any lead row
2. **Via API:** `POST /api/leads/{id}/qualify`
3. **Via Workflow:** Create a workflow with `QUALIFY_LEAD` action (auto-triggers on events)

### How It Works
1. Lead data (name, email, phone, source, notes) is sent to OpenAI
2. AI analyzes the data and returns a structured JSON response
3. The lead's `score`, `category`, and metadata are automatically updated
4. An `ai_qualified` activity is logged

---

## 7. Workflow Automation

Workflows are event-driven automations that execute when specific triggers fire.

### Triggers
| Trigger | Fires When |
|---------|------------|
| `ON_LEAD_CREATED` | A new lead is created |
| `ON_LEAD_UPDATED` | Any lead field is updated |
| `ON_SCORE_CHANGED` | The lead's AI score changes |

### Conditions (Optional Filters)
Each workflow can have conditions to filter which leads trigger it:

```json
[
  { "field": "score", "operator": "gte", "value": 70 },
  { "field": "source", "operator": "eq", "value": "webhook" }
]
```

**Supported operators:** `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `contains`
**Supported fields:** Any lead field (`score`, `status`, `source`, `category`, `name`, `email`, etc.)

### Actions
| Action Type | Description |
|-------------|-------------|
| `QUALIFY_LEAD` | Run AI qualification |
| `SEND_EMAIL` | Send email to the lead |
| `SEND_WHATSAPP` | Send WhatsApp message |
| `UPDATE_STATUS` | Change lead status |
| `WAIT` | Pause for N milliseconds (max 60s in current implementation) |

### Example Workflow
**"Auto-qualify hot web leads":**
- **Trigger:** `ON_LEAD_CREATED`
- **Conditions:** `[{ "field": "source", "operator": "eq", "value": "web_form" }]`
- **Actions:** `[{ "type": "QUALIFY_LEAD", "config": {} }]`

Workflows can be toggled active/paused from the Settings page.

---

## 8. WhatsApp Integration

LeadFlow supports 4 WhatsApp providers — switch via the `WHATSAPP_PROVIDER` env variable.

### Providers

| Provider | Use Case | Setup |
|----------|----------|-------|
| `mock` | Development/testing | No setup needed (default) |
| `twilio` | Production (Twilio API) | Set `TWILIO_*` env vars |
| `meta` | Production (Meta Cloud API) | Set `META_*` env vars |
| `baileys` | Self-hosted (QR code auth) | Set `BAILEYS_SESSION_PATH` |

### Testing
1. Go to **Settings → WhatsApp Integration**
2. Enter a phone number and message
3. Click **Send Test** — results shown in real-time
4. Or call `POST /api/whatsapp-test` directly

### Via API
```bash
curl -X POST /api/whatsapp-test \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "+1234567890", "message": "Hello from LeadFlow!"}'
```

---

## 9. Email Integration

### Providers
- **Mock** (default): Emails logged to console, no external service needed
- **SMTP**: Configure `SMTP_*` variables for real email delivery (SendGrid, Mailgun, etc.)

### Configuration
Set in `.env.local`:
```env
EMAIL_PROVIDER="mock"          # or remove for real SMTP
SMTP_HOST="smtp.sendgrid.net"
SMTP_PORT="587"
SMTP_USER="apikey"
SMTP_PASS="SG.xxxxx"
EMAIL_FROM="LeadFlow <noreply@yourapp.com>"
```

### Usage
Emails are triggered automatically via **Workflow Engine** `SEND_EMAIL` actions.

---

## 10. Settings Page

**Route:** `/settings`

### Workflow Management
- View all workflows with their trigger, status (Active/Paused), and action count
- Toggle workflows on/off with the toggle switch
- Workflows are automatically created during onboarding

### WhatsApp Integration Testing
- Send test messages to any phone number
- View provider configuration status
- Test connection to your configured WhatsApp provider

---

## 11. API Reference

All endpoints require authentication (NextAuth session). Responses use the format:
```json
{ "success": true, "data": { ... } }
```

### Leads

| Method | Endpoint | Body/Params |
|--------|----------|-------------|
| `GET` | `/api/leads?page=1&limit=10&status=new&source=manual` | Query params for filtering |
| `POST` | `/api/leads` | `{ name, email?, phone?, source?, status?, notes? }` |
| `GET` | `/api/leads/:id` | — |
| `PATCH` | `/api/leads/:id` | Partial lead fields |
| `DELETE` | `/api/leads/:id` | — |
| `POST` | `/api/leads/:id/qualify` | — (triggers AI) |

### Dashboard

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/dashboard` | All dashboard stats, charts, recent activity |

### Workflows

| Method | Endpoint | Body |
|--------|----------|------|
| `GET` | `/api/workflows` | — |
| `PATCH` | `/api/workflows` | `{ id, isActive }` |

### WhatsApp Test

| Method | Endpoint | Body |
|--------|----------|------|
| `POST` | `/api/whatsapp-test` | `{ phoneNumber, message }` |

---

## 12. Configuration Deep Dive

### Required Variables
| Variable | Example | Notes |
|----------|---------|-------|
| `DATABASE_URL` | `postgresql://user:pass@host:5432/dbname` | PostgreSQL connection |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` | Must be 32+ characters |
| `NEXTAUTH_URL` | `http://localhost:3000` | Your app URL |
| `OPENAI_API_KEY` | `sk-proj-...` | From OpenAI dashboard |

### Optional Variables
| Variable | Default | Notes |
|----------|---------|-------|
| `OPENAI_MODEL` | `gpt-4o-mini` | Any OpenAI chat model |
| `WHATSAPP_PROVIDER` | `mock` | `mock`/`twilio`/`meta`/`baileys` |
| `EMAIL_PROVIDER` | `mock` | Set SMTP vars for real email |

---

## 13. Database Management

### Prisma Commands
```bash
npx prisma studio      # GUI database browser (http://localhost:5555)
npx prisma db push      # Push schema changes to DB
npx prisma db seed      # Re-seed demo data
npx prisma generate     # Regenerate Prisma Client after schema changes
npx prisma migrate dev  # Create a migration (for production workflows)
```

### Schema Models
| Model | Description |
|-------|-------------|
| `Organization` | Tenant with settings and subscription tier |
| `User` | Auth user linked to an organization |
| `Lead` | Core CRM entity with score, category, status |
| `Activity` | Audit log of all lead events |
| `Workflow` | Automation rules with triggers, conditions, actions |
| `MessageLog` | Record of all sent emails and WhatsApp messages |

---

## 14. Troubleshooting

| Issue | Solution |
|-------|----------|
| `OPENAI_API_KEY missing` | Set in `.env.local` — AI features won't work without it |
| `Database connection failed` | Check `DATABASE_URL` and that PostgreSQL is running |
| `Login fails` | Run `npx prisma db seed` to create demo user |
| `Build fails on baileys` | Expected if `@whiskeysockets/baileys` isn't installed — the webpack config handles this |
| `npm install errors` | Use `npm install --legacy-peer-deps` |
| `Prisma client not generated` | Run `npx prisma generate` after cloning |
| `WhatsApp sends fail` | Set `WHATSAPP_PROVIDER=mock` for testing without real credentials |

---

> **Made with ❤️ using Next.js, Prisma, OpenAI, and TypeScript**
