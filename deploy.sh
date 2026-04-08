#!/bin/bash
# ================================================================
#  LeadFlow AI — ONE-CLICK DEPLOY SCRIPT
#  Run this from inside your cloned ai-crm repo folder
# ================================================================

#!/bin/bash

echo "🚀 Starting deployment..."

# Check required environment variables
if [ -z "$VERCEL_TOKEN" ]; then
  echo "❌ VERCEL_TOKEN is not set"
  exit 1
fi

if [ -z "$OPENAI_API_KEY" ]; then
  echo "❌ OPENAI_API_KEY is not set"
  exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Prisma setup
echo "🛢️ Running Prisma..."
npx prisma generate
npx prisma db push

# Seed database (optional)
echo "🌱 Seeding database..."
npx prisma db seed || echo "Seed skipped"

# Deploy to Vercel
echo "🚀 Deploying to Vercel..."
npx vercel --prod --token=$VERCEL_TOKEN

echo "✅ Deployment completed!"