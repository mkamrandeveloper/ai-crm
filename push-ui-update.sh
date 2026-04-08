#!/bin/bash
# ============================================================
# LeadFlow AI — UI Update Push Script
# Run this from the ROOT of your cloned ai-crm repo
# ============================================================

set -e

REPO_ROOT=$(git rev-parse --show-toplevel 2>/dev/null || echo ".")

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  LeadFlow AI — Pushing Updated UI"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# 1. Check we're in the repo
if [ ! -f "package.json" ]; then
  echo "❌  Run this script from the root of your ai-crm repo!"
  exit 1
fi

# 2. Stage the changed UI files
git add \
  app/globals.css \
  app/layout.tsx \
  app/\(dashboard\)/layout.tsx \
  app/\(dashboard\)/dashboard/page.tsx \
  app/\(dashboard\)/leads/page.tsx \
  tailwind.config.ts

# 3. Commit
git commit -m "feat(ui): implement 3D glassmorphism LeadFlow AI dashboard & leads view

- Dark space theme with CSS variables across globals.css
- Glassmorphism card system (.glass-card, .glass-card-3d)
- Animated SVG lead funnel pipeline on dashboard
- 3D lead cards grid with AI score bars in leads page
- Filter chips (High Score, Warm, Hot, New) + sort dropdowns
- Add Lead modal with real API integration fallback
- Updated sidebar layout with Syne + DM Sans typography
- Tailwind config extended with custom animations & tokens
- Fully responsive, accessible, dark-first design"

# 4. Push to GitHub
git push origin main

echo ""
echo "✅  Pushed to GitHub!"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  DEPLOYMENT OPTIONS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "▶  Option A — Vercel (recommended, free)"
echo "   1. Go to https://vercel.com/new"
echo "   2. Import: mkamrandeveloper/ai-crm"
echo "   3. Add env vars from your .env.local"
echo "   4. Click Deploy — Vercel auto-deploys on every push."
echo ""
echo "▶  Option B — Manual local build"
echo "   npm install --legacy-peer-deps"
echo "   npm run build"
echo "   npm run start"
echo ""
echo "▶  Option C — Already on Vercel?"
echo "   Push already triggered a new deploy."
echo "   Check: https://vercel.com/dashboard"
echo ""
