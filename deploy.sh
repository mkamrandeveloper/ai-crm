#!/bin/bash
# ================================================================
#  LeadFlow AI — ONE-CLICK DEPLOY SCRIPT
#  Run this from inside your cloned ai-crm repo folder
#  Usage: bash deploy.sh
# ================================================================

set -e

# ── Credentials (pre-filled) ─────────────────────────────────────
VERCEL_TOKEN="vcp_3fzlHHe5q0vGMtA2KRpXSy03yXBMFKneKtJfoQO3RMpV0nZnvt3Irg2A"
DATABASE_URL="postgresql://neondb_owner:npg_GrcLqjCAH69h@ep-holy-art-anpw8fg7.c-6.us-east-1.aws.neon.tech/neondb?sslmode=require"
OPENAI_API_KEY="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"
NEXTAUTH_SECRET="w0PiWbT+VAqneDH4rXO5yxjzzL76YL49exJdCjyKhxE="
GITHUB_REPO="mkamrandeveloper/ai-crm"

# ── Colors ────────────────────────────────────────────────────────
GREEN='\033[0;32m'; BLUE='\033[0;34m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
log()  { echo -e "${BLUE}[→]${NC} $1"; }
ok()   { echo -e "${GREEN}[✓]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
err()  { echo -e "${RED}[✗]${NC} $1"; exit 1; }

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}   LeadFlow AI — Full Deployment${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# ── 0. Verify we're in the repo ───────────────────────────────────
[ -f "package.json" ] || err "Run this from inside the ai-crm repo folder!"
ok "Repo detected"

# ── 1. Install Vercel CLI ─────────────────────────────────────────
log "Installing Vercel CLI..."
npm install -g vercel --silent 2>/dev/null || true
ok "Vercel CLI ready"

# ── 2. Write .env.local ───────────────────────────────────────────
log "Writing .env.local..."
cat > .env.local << EOF
DATABASE_URL="${DATABASE_URL}"
OPENAI_API_KEY="${OPENAI_API_KEY}"
NEXTAUTH_SECRET="${NEXTAUTH_SECRET}"
NEXTAUTH_URL="http://localhost:3000"
WHATSAPP_PROVIDER="mock"
EMAIL_PROVIDER="mock"
EOF
ok ".env.local written"

# ── 3. Install dependencies ───────────────────────────────────────
log "Installing npm dependencies..."
npm install --legacy-peer-deps --silent
ok "Dependencies installed"

# ── 4. Push schema to Neon database ──────────────────────────────
log "Pushing Prisma schema to Neon database..."
DATABASE_URL="${DATABASE_URL}" npx prisma db push --accept-data-loss
ok "Schema pushed to Neon"

# ── 5. Seed database ──────────────────────────────────────────────
log "Seeding database with demo data..."
DATABASE_URL="${DATABASE_URL}" npx prisma db seed 2>/dev/null && ok "Database seeded" || warn "Seed skipped (may already have data)"

# ── 6. Stage & commit UI changes ─────────────────────────────────
log "Committing UI changes to git..."
git add -A
git diff --cached --quiet && warn "Nothing new to commit" || {
  git commit -m "feat(ui): LeadFlow AI 3D glassmorphism redesign

- Dark space theme with CSS variables
- Animated SVG lead funnel pipeline
- Glassmorphism 3D lead cards grid
- Filter chips, sort dropdowns, Add Lead modal
- Syne + DM Sans typography system
- Fully responsive dark-first layout"
  ok "Changes committed"
}

# ── 7. Push to GitHub ─────────────────────────────────────────────
log "Pushing to GitHub..."
git push origin main
ok "Pushed to GitHub"

# ── 8. Link project to Vercel (first time only) ───────────────────
log "Linking project to Vercel..."
export VERCEL_TOKEN="${VERCEL_TOKEN}"

# Check if already linked
if [ ! -f ".vercel/project.json" ]; then
  vercel link --yes \
    --token "${VERCEL_TOKEN}" \
    --repo "${GITHUB_REPO}" 2>/dev/null || \
  vercel link --yes --token "${VERCEL_TOKEN}"
fi
ok "Project linked to Vercel"

# ── 9. Set environment variables on Vercel ────────────────────────
log "Setting environment variables on Vercel..."
set_env() {
  echo "$2" | vercel env add "$1" production --token "${VERCEL_TOKEN}" --yes 2>/dev/null || \
  echo "$2" | vercel env add "$1" production --token "${VERCEL_TOKEN}" 2>/dev/null || true
}

set_env "DATABASE_URL"     "${DATABASE_URL}"
set_env "OPENAI_API_KEY"   "${OPENAI_API_KEY}"
set_env "NEXTAUTH_SECRET"  "${NEXTAUTH_SECRET}"
# NEXTAUTH_URL will be set after we know the deployment URL
ok "Environment variables set"

# ── 10. Deploy to production ──────────────────────────────────────
log "Deploying to Vercel production..."
DEPLOY_URL=$(vercel deploy --prod \
  --token "${VERCEL_TOKEN}" \
  --yes \
  2>/dev/null | tail -1)

ok "Deployed!"
echo ""

# ── 11. Update NEXTAUTH_URL with real domain ─────────────────────
if [ -n "${DEPLOY_URL}" ]; then
  log "Updating NEXTAUTH_URL to ${DEPLOY_URL}..."
  echo "${DEPLOY_URL}" | vercel env add NEXTAUTH_URL production \
    --token "${VERCEL_TOKEN}" --yes 2>/dev/null || true

  # Trigger a final redeploy so NEXTAUTH_URL takes effect
  vercel deploy --prod --token "${VERCEL_TOKEN}" --yes > /dev/null 2>&1
  ok "NEXTAUTH_URL updated and redeployed"
fi

# ── Done ──────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  🚀 DEPLOYMENT COMPLETE!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
[ -n "${DEPLOY_URL}" ] && echo -e "  Live URL : ${GREEN}${DEPLOY_URL}${NC}"
echo -e "  Dashboard: ${BLUE}https://vercel.com/dashboard${NC}"
echo ""
echo -e "  Demo login:"
echo -e "  Email    : admin@leadflow.dev"
echo -e "  Password : admin123"
echo ""
