# LeadFlow CRM — API Test Collection
# ══════════════════════════════════════════════════════════════════
# Base URL: http://localhost:3000
# 
# Prerequisites:
#   1. npm run dev (server running)
#   2. npm run db:seed (seed data loaded)
#   3. Get a session cookie by logging in first
#
# Quick login to get cookie:
#   curl -s -c cookies.txt -X POST http://localhost:3000/api/auth/callback/credentials \
#     -H "Content-Type: application/json" \
#     -d '{"email":"sarah@apexdigital.com","password":"password123","csrfToken":"<token>","callbackUrl":"/"}'
# ══════════════════════════════════════════════════════════════════

BASE="http://localhost:3000"
COOKIES="-b cookies.txt -c cookies.txt"

# ── 1. AUTH: Register a new user (creates isolated org) ────────────

curl -s -X POST "$BASE/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice Thompson",
    "email": "alice@newagency.com",
    "password": "securepassword123",
    "orgName": "Bright Future Agency"
  }' | jq .

# Expected: { "success": true, "data": { "userId": "...", "orgId": "..." } }


# ── 2. LEADS: Create a lead ─────────────────────────────────────────

curl -s $COOKIES -X POST "$BASE/api/leads" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jordan Blake",
    "email": "jordan@techstartup.io",
    "phone": "+14155559999",
    "source": "linkedin",
    "notes": "Interested in enterprise plan. Budget $30k. Decision maker.",
    "tags": ["enterprise", "decision-maker"],
    "runWorkflow": true
  }' | jq .

# Expected: 201 Created with lead object; workflow triggered async


# ── 3. LEADS: List with filters ─────────────────────────────────────

# All leads (org-scoped)
curl -s $COOKIES "$BASE/api/leads" | jq '.data.total'

# Hot leads only
curl -s $COOKIES "$BASE/api/leads?category=Hot&pageSize=10" | jq '.data.items[].name'

# High-score leads
curl -s $COOKIES "$BASE/api/leads?scoreMin=70" | jq '.data.items[] | {name, score, category}'

# Search by name
curl -s $COOKIES "$BASE/api/leads?search=Marcus" | jq '.data.items[].name'

# Converted leads
curl -s $COOKIES "$BASE/api/leads?status=converted" | jq .

# Paginated
curl -s $COOKIES "$BASE/api/leads?page=1&pageSize=5" | jq '{total: .data.total, showing: (.data.items | length)}'


# ── 4. LEADS: Get single lead by ID ─────────────────────────────────

LEAD_ID="<paste-a-lead-id>"

curl -s $COOKIES "$BASE/api/leads/$LEAD_ID" | jq '.data | {name, score, category, status}'


# ── 5. LEADS: Update status and notes ───────────────────────────────

curl -s $COOKIES -X PATCH "$BASE/api/leads/$LEAD_ID" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "qualified",
    "notes": "Completed discovery call. Strong fit. Sending proposal Monday."
  }' | jq '.data | {name, status, notes}'


# ── 6. AI QUALIFY: Run AI qualification on a lead ───────────────────

curl -s $COOKIES -X POST "$BASE/api/leads/$LEAD_ID/qualify" \
  -H "Content-Type: application/json" \
  -d '{}' | jq '.data.qualification'

# Expected: { score, category, summary, suggestedReply, reasoning }

# Qualify with incoming WhatsApp message context
curl -s $COOKIES -X POST "$BASE/api/leads/$LEAD_ID/qualify" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Hi! I saw your ad. We need a CRM for our 50-person sales team asap. Budget around $5k/mo."
  }' | jq '.data.qualification'


# ── 7. DASHBOARD: Aggregate org stats ───────────────────────────────

curl -s $COOKIES "$BASE/api/dashboard" | jq '.data | {
  totalLeads,
  conversionRate,
  avgScore,
  newLeadsThisWeek,
  leadsByCategory
}'

# Full dashboard
curl -s $COOKIES "$BASE/api/dashboard" | jq .


# ── 8. WORKFLOWS: List workflows ─────────────────────────────────────

curl -s $COOKIES "$BASE/api/workflows" | jq '.data[] | {name, trigger, isActive, stepsCount: (.steps | length)}'


# ── 9. WORKFLOWS: Create a custom workflow ───────────────────────────

curl -s $COOKIES -X POST "$BASE/api/workflows" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "VIP Lead Fast Track",
    "description": "Immediately escalate very high-score leads",
    "trigger": "ON_LEAD_CREATED",
    "isActive": true,
    "steps": [
      { "type": "QUALIFY_LEAD", "order": 1 },
      {
        "type": "BRANCH",
        "order": 2,
        "conditions": [
          {
            "condition": { "scoreGte": 85, "category": "Hot" },
            "actions": [
              { "type": "SEND_EMAIL", "template": "hot_lead", "subject": "🚨 VIP Lead Alert" },
              { "type": "SEND_WHATSAPP", "template": "hot_whatsapp" },
              { "type": "UPDATE_STATUS", "status": "qualified" }
            ]
          }
        ]
      }
    ]
  }' | jq .


# ── 10. WORKFLOWS: Toggle active state ───────────────────────────────

WORKFLOW_ID="<paste-workflow-id>"

curl -s $COOKIES -X PATCH "$BASE/api/workflows" \
  -H "Content-Type: application/json" \
  -d "{\"id\": \"$WORKFLOW_ID\", \"isActive\": false}" | jq '.data.isActive'


# ── 11. WHATSAPP: Test provider abstraction layer ────────────────────

# Check active provider
curl -s $COOKIES "$BASE/api/whatsapp-test" | jq .

# Send test message via mock provider
curl -s $COOKIES -X POST "$BASE/api/whatsapp-test" \
  -H "Content-Type: application/json" \
  -d '{
    "to": "+14155551234",
    "body": "Hello from LeadFlow! This is an end-to-end test of the WhatsApp abstraction layer.",
    "leadId": "optional-lead-id"
  }' | jq .

# Expected (mock): { success: true, data: { provider: "mock", externalId: "mock_..." } }
# Server console will show: 📱 [MockWhatsApp] Message payload: { ... }


# ── 12. TENANT ISOLATION: Verify org scoping ─────────────────────────
#
# Test that Sarah's leads (Apex Digital) are NOT accessible to Robert (NexGen Realty)
#
# Step 1: Get all of Sarah's lead IDs
#   Login as sarah@apexdigital.com → get leads → copy any lead ID
#
# Step 2: Login as robert@nexgenrealty.com
#
# Step 3: Try to GET/PATCH that lead ID as Robert
#   curl -s $COOKIES_ROBERT "$BASE/api/leads/<SARAHS_LEAD_ID>"
#   Expected: { "success": false, "error": "Lead not found" }  ← NOT 403, 404 is intentional
#
# Step 4: Confirm Robert's dashboard shows only NexGen leads
#   curl -s $COOKIES_ROBERT "$BASE/api/dashboard"
#   Should show 6 leads, none matching Apex Digital data

echo "All tests complete. Check server logs for workflow execution and WhatsApp console output."
