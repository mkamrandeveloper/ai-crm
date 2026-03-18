# 🚀 LeadFlow CRM — AI-Powered Lead Generation & CRM Automation

A full-stack, multi-tenant SaaS platform for AI-powered lead qualification, CRM automation, and real-time analytics.

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4o-412991?logo=openai)

---

## ✨ Features

| Feature | Description |
|---|---|
| **AI Lead Qualification** | Automatically scores (0–100), categorizes (Hot/Warm/Cold), and summarizes leads using OpenAI |
| **CRM Dashboard** | Real-time stats, lead-trend charts, source/status/category breakdowns, recent activity |
| **Lead Pipeline** | Kanban-style drag-and-drop board with status columns |
| **Workflow Engine** | Event-driven automations: auto-qualify, send emails/WhatsApp, update statuses |
| **Multi-Tenant** | Full data isolation per organization with role-based access |
| **WhatsApp Integration** | Pluggable provider (Mock/Twilio/Meta Cloud API/Baileys) |
| **Email Automation** | SMTP-based email via Nodemailer |
| **RESTful API** | Full CRUD endpoints for leads, workflows, dashboard data |

---

## 🏗️ Tech Stack

- **Frontend:** Next.js 14 (App Router), React 18, Recharts, Radix UI, Tailwind CSS
- **Backend:** Next.js API Routes, NextAuth.js (Credentials)
- **Database:** PostgreSQL + Prisma ORM
- **AI:** OpenAI API (GPT-4o-mini default)
- **Messaging:** Nodemailer (email), Twilio/Meta/Baileys (WhatsApp)

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+
- **PostgreSQL** running locally or remotely
- **OpenAI API key** (for AI features)

### 1. Clone & Install

```bash
git clone https://github.com/<your-username>/ai-crm.git
cd ai-crm
npm install --legacy-peer-deps
```

### 2. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local` with your credentials:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/leadflow_dev"
NEXTAUTH_SECRET="<run: openssl rand -base64 32>"
NEXTAUTH_URL="http://localhost:3000"
OPENAI_API_KEY="sk-proj-..."
```

### 3. Database Setup

```bash
npx prisma db push        # Create tables
npx prisma db seed         # Seed demo data
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Demo Login

| Email | Password |
|---|---|
| `admin@leadflow.dev` | `admin123` |

---

## 📁 Project Structure

```
ai-crm/
├── app/
│   ├── (dashboard)/          # Authenticated pages
│   │   ├── dashboard/        # Analytics dashboard
│   │   ├── leads/            # Lead management
│   │   ├── pipeline/         # Kanban pipeline
│   │   └── settings/         # Workflows & integrations
│   ├── api/                  # REST API routes
│   │   ├── auth/             # NextAuth + registration
│   │   ├── dashboard/        # Dashboard aggregations
│   │   ├── leads/            # Lead CRUD + AI qualify
│   │   ├── workflows/        # Workflow CRUD
│   │   └── whatsapp-test/    # WhatsApp integration test
│   └── login/                # Auth page
├── components/ui/            # Radix UI components
├── lib/
│   ├── ai.ts                 # OpenAI abstraction layer
│   ├── auth.ts               # NextAuth configuration
│   ├── email.ts              # Nodemailer wrapper
│   ├── prisma.ts             # Prisma client singleton
│   ├── whatsapp.ts           # WhatsApp provider factory
│   └── workflow-engine.ts    # Event-driven automation engine
├── prisma/
│   ├── schema.prisma         # Database schema
│   └── seed.ts               # Demo data seeder
└── types/index.ts            # Shared TypeScript types
```

---

## 🔌 API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/leads` | List leads (paginated, filterable) |
| `POST` | `/api/leads` | Create a new lead |
| `GET` | `/api/leads/:id` | Get single lead with activities |
| `PATCH` | `/api/leads/:id` | Update a lead |
| `DELETE` | `/api/leads/:id` | Delete a lead |
| `POST` | `/api/leads/:id/qualify` | AI-qualify a lead |
| `GET` | `/api/dashboard` | Dashboard stats & charts |
| `GET` | `/api/workflows` | List workflows |
| `PATCH` | `/api/workflows` | Toggle workflow active state |
| `POST` | `/api/whatsapp-test` | Test WhatsApp integration |

---

## ⚙️ Environment Variables

See [`.env.example`](.env.example) for the full reference. Key variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | ✅ | Auth session secret (32+ chars) |
| `OPENAI_API_KEY` | ✅ | OpenAI API key for AI features |
| `WHATSAPP_PROVIDER` | ❌ | `mock` (default) / `twilio` / `meta` / `baileys` |
| `EMAIL_PROVIDER` | ❌ | `mock` (default) / set SMTP vars for real email |

---

## 🧰 Scripts

```bash
npm run dev          # Development server
npm run build        # Production build
npm run start        # Start production server
npx prisma studio    # Database GUI
npx prisma db push   # Sync schema to DB
npx prisma db seed   # Seed demo data
```

---

## 📄 License

MIT

