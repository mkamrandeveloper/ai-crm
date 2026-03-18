# LeadFlow CRM — Deployment Guide & Production Checklist
# ══════════════════════════════════════════════════════════════

## STEP 1 — DATABASE (Neon or Supabase)

### Option A: Neon (Recommended for Vercel)
1. Sign up at https://neon.tech
2. Create project → copy the connection string
3. Format: postgresql://[user]:[password]@[host]/[db]?sslmode=require

### Option B: Supabase
1. Sign up at https://supabase.com
2. New Project → Settings → Database → Connection string (URI)
3. Use the "Transaction" pooler for serverless: port 6543

### Run migrations:
```bash
# Set DATABASE_URL in your environment first
npx prisma migrate deploy          # Production migrations
npx prisma generate                # Regenerate client
npx prisma db seed                 # Load seed data (optional)
```

---

## STEP 2 — DEPLOY BACKEND/FRONTEND (Vercel)

Vercel handles the full Next.js app (API routes + frontend together).

```bash
# 1. Install Vercel CLI
npm i -g vercel

# 2. Login
vercel login

# 3. Deploy
vercel --prod

# 4. Set environment variables
vercel env add DATABASE_URL
vercel env add NEXTAUTH_SECRET
vercel env add NEXTAUTH_URL        # Set to: https://your-app.vercel.app
vercel env add OPENAI_API_KEY
vercel env add WHATSAPP_PROVIDER   # mock for first deploy
vercel env add EMAIL_PROVIDER      # mock for first deploy
# Add remaining vars as needed
```

**Or use Vercel dashboard:**
- Project → Settings → Environment Variables → Add each from .env.example

---

## STEP 3 — SEPARATE BACKEND (Render or Railway) [Optional]

Only needed if you want to run the Next.js API routes as a standalone Node server.

### Render:
1. New → Web Service → connect GitHub repo
2. Build Command: `npm install && npm run build`
3. Start Command: `npm start`
4. Add all environment variables in the Environment tab
5. Set DATABASE_URL to your Neon/Supabase connection string

### Railway:
1. New Project → Deploy from GitHub
2. Variables tab → add all from .env.example
3. Railway auto-detects Next.js and configures the build

---

## STEP 4 — RUN MIGRATIONS IN PRODUCTION

```bash
# From your local machine with DATABASE_URL set to production DB:
DATABASE_URL="postgresql://..." npx prisma migrate deploy
DATABASE_URL="postgresql://..." npx prisma db seed
```

Or add a `postbuild` script to `package.json`:
```json
"postbuild": "prisma migrate deploy"
```

---

## PRODUCTION READINESS CHECKLIST

### ✅ Security
- [ ] NEXTAUTH_SECRET is 32+ random chars (never reused)
- [ ] All API keys in environment variables (never in code)
- [ ] .env.local is in .gitignore
- [ ] Security headers configured in next.config.js ✓
- [ ] No sensitive data in client-side code
- [ ] Passwords hashed with bcrypt (cost factor 12) ✓

### ✅ Tenant Isolation Audit
- [ ] org_id enforced on ALL lead queries (WHERE orgId = session.orgId) ✓
- [ ] Dashboard aggregations scoped by orgId ✓
- [ ] Workflow execution validates orgId before running ✓
- [ ] AI qualification verifies ownership before processing ✓
- [ ] Message logs scoped per org ✓
- [ ] Lead update/delete verifies ownership before writing ✓
- [ ] orgId always from JWT session, NEVER from request body ✓
- [ ] Test: cross-tenant access returns 404, not 403 (intentional — no data leakage) ✓

### ✅ Input Validation
- [ ] All API routes use Zod schemas ✓
- [ ] String lengths bounded (name max 200, notes max 5000) ✓
- [ ] Enum values validated (status, source, category) ✓
- [ ] Numeric ranges validated (score 0-100) ✓
- [ ] Email format validated ✓
- [ ] Phone format validated ✓

### ✅ Rate Limiting (Add in production)
```typescript
// middleware.ts — Add rate limiting with upstash/ratelimit or similar
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, "1 m"), // 100 req/min per IP
});

export async function middleware(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "127.0.0.1";
  const { success } = await ratelimit.limit(ip);
  if (!success) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }
}

export const config = {
  matcher: ["/api/((?!auth/callback).*)"],
};
```

### ✅ CORS (Already handled by Next.js defaults)
- API routes only accessible from same origin by default
- Add explicit CORS headers only if building a separate API:
```typescript
// In route handlers:
const headers = {
  "Access-Control-Allow-Origin": process.env.APP_URL || "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};
```

### ✅ Error Handling
- [ ] All API routes wrapped in try/catch ✓
- [ ] AI calls have fallback values ✓
- [ ] WhatsApp failures logged but don't crash workflow ✓
- [ ] Email failures logged but don't crash workflow ✓
- [ ] No stack traces exposed to client ✓

### ✅ Performance
- [ ] Prisma singleton prevents connection pool exhaustion ✓
- [ ] Dashboard uses Promise.all for parallel queries ✓
- [ ] Leads API has pagination (default 20/page) ✓
- [ ] Database indexes on orgId, status, score, source ✓
- [ ] Workflow runs non-blocking (fire-and-forget) ✓

### ✅ WhatsApp Abstraction
- [ ] Active provider configured via WHATSAPP_PROVIDER env ✓
- [ ] All 4 providers implement identical interface ✓
- [ ] Switching providers = zero application code changes ✓
- [ ] Mock provider safe for dev/testing ✓
- [ ] Provider selection logged on startup ✓

---

## PRISMA MIGRATION COMMANDS REFERENCE

```bash
# Development
npx prisma migrate dev --name init          # Create + apply migration
npx prisma migrate dev --name add_feature   # Add new migration
npx prisma generate                          # Regenerate client after schema change
npx prisma studio                            # GUI database browser
npx prisma db push                           # Push schema without migration history (dev only)

# Production
npx prisma migrate deploy                    # Apply pending migrations (CI/CD)
npx prisma migrate status                    # Check migration status

# Seeding
npx prisma db seed                           # Run prisma/seed.ts
ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed.ts  # Direct

# Reset (⚠️ destroys all data)
npx prisma migrate reset                     # Reset DB + re-run all migrations
```

---

## ENVIRONMENT VARIABLES QUICK REFERENCE

| Variable | Required | Description |
|---|---|---|
| DATABASE_URL | ✅ Always | PostgreSQL connection string |
| NEXTAUTH_SECRET | ✅ Always | JWT signing secret (32+ chars) |
| NEXTAUTH_URL | ✅ Always | Your deployment URL |
| OPENAI_API_KEY | ✅ For AI features | OpenAI key |
| WHATSAPP_PROVIDER | ✅ Always | mock/twilio/meta/baileys |
| TWILIO_ACCOUNT_SID | When provider=twilio | Twilio credentials |
| TWILIO_AUTH_TOKEN | When provider=twilio | Twilio credentials |
| TWILIO_WHATSAPP_FROM | When provider=twilio | Sender number |
| META_WHATSAPP_TOKEN | When provider=meta | Meta Cloud API token |
| META_PHONE_NUMBER_ID | When provider=meta | Meta phone number ID |
| BAILEYS_SESSION_PATH | When provider=baileys | Session file path |
| EMAIL_PROVIDER | Optional | mock/nodemailer |
| SMTP_HOST | For real email | SMTP server host |
| SMTP_PORT | For real email | Usually 587 |
| SMTP_USER | For real email | SMTP username |
| SMTP_PASS | For real email | SMTP password |
| EMAIL_FROM | For real email | Sender address |
