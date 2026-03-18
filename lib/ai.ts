// ============================================================
// AI Abstraction Layer — wraps OpenAI, swappable LLM
// All functions include full error handling and fallbacks
// ============================================================
import OpenAI from 'openai'

let _openai: OpenAI | null = null
function getOpenAI(): OpenAI {
  if (!_openai) {
    _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  }
  return _openai
}
const MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini'

export interface QualifyResult {
  score: number          // 0–100
  category: 'Hot' | 'Warm' | 'Cold'
  summary: string
  suggestedReply: string
}

export interface LeadData {
  name: string
  email?: string | null
  phone?: string | null
  source: string
  notes?: string | null
  metadata?: Record<string, any>
}

// ── 1. qualifyLead ────────────────────────────────────────
export async function qualifyLead(
  leadData: LeadData,
  message?: string
): Promise<QualifyResult> {
  const fallback: QualifyResult = {
    score: 50,
    category: 'Warm',
    summary: 'Unable to qualify automatically. Manual review recommended.',
    suggestedReply: `Hi ${leadData.name}, thank you for reaching out! We'll be in touch shortly.`,
  }

  try {
    const prompt = `You are a senior sales qualification expert. Analyze this lead and return ONLY a valid JSON object.

Lead Information:
- Name: ${leadData.name}
- Email: ${leadData.email ?? 'N/A'}
- Phone: ${leadData.phone ?? 'N/A'}
- Source: ${leadData.source}
- Notes: ${leadData.notes ?? 'None'}
- Additional Context: ${message ?? 'None'}
- Metadata: ${JSON.stringify(leadData.metadata ?? {})}

Evaluate based on: budget signals, authority, need clarity, timeline urgency, engagement quality.

Return this exact JSON structure:
{
  "score": <integer 0-100>,
  "category": "<Hot|Warm|Cold>",
  "summary": "<2-3 sentence qualification summary>",
  "suggestedReply": "<personalized first message to send this lead>"
}

Rules:
- score >= 70 AND clear buying intent = Hot
- score 40-69 OR unclear intent = Warm  
- score < 40 OR no clear need = Cold`

    const response = await getOpenAI().chat.completions.create({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 500,
    })

    const content = response.choices[0]?.message?.content
    if (!content) return fallback

    const parsed = JSON.parse(content)
    const score = Math.min(100, Math.max(0, parseInt(parsed.score) || 50))
    const category =
      parsed.category === 'Hot' ? 'Hot' :
      parsed.category === 'Warm' ? 'Warm' : 'Cold'

    return {
      score,
      category,
      summary: parsed.summary ?? fallback.summary,
      suggestedReply: parsed.suggestedReply ?? fallback.suggestedReply,
    }
  } catch (err) {
    console.error('[AI] qualifyLead error:', err)
    return fallback
  }
}

// ── 2. generateFollowUp ───────────────────────────────────
export async function generateFollowUp(
  leadData: LeadData,
  context?: string
): Promise<string> {
  const fallback = `Hi ${leadData.name},\n\nJust following up to see if you have any questions. We'd love to help!\n\nBest regards`

  try {
    const response = await getOpenAI().chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are a helpful sales assistant. Write personalized, concise follow-up messages. Max 100 words. No fluff.',
        },
        {
          role: 'user',
          content: `Write a follow-up message for: ${leadData.name} (source: ${leadData.source}).${context ? ` Context: ${context}` : ''} Notes: ${leadData.notes ?? 'None'}.`,
        },
      ],
      temperature: 0.7,
      max_tokens: 200,
    })
    return response.choices[0]?.message?.content ?? fallback
  } catch (err) {
    console.error('[AI] generateFollowUp error:', err)
    return fallback
  }
}

// ── 3. summarizeNotes ─────────────────────────────────────
export async function summarizeNotes(conversationHistory: string): Promise<string> {
  const fallback = 'Summary unavailable. Review conversation manually.'

  try {
    const response = await getOpenAI().chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: 'Summarize this lead conversation into 3-5 concise bullet points. Focus on: key info shared, objections, next steps, buying signals.',
        },
        { role: 'user', content: conversationHistory },
      ],
      temperature: 0.2,
      max_tokens: 300,
    })
    return response.choices[0]?.message?.content ?? fallback
  } catch (err) {
    console.error('[AI] summarizeNotes error:', err)
    return fallback
  }
}
