// Shared API utilities: auth guard, error responses, input sanitization
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/rate-limit'
import { ZodError } from 'zod'

export interface AuthenticatedContext {
  userId: string
  orgId: string
  role: string
}

export async function requireAuth(req: NextRequest): Promise<AuthenticatedContext | NextResponse> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.orgId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Rate limiting per org
  const { allowed, remaining } = rateLimit(`org:${session.user.orgId}`)
  if (!allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
  }

  return {
    userId: session.user.id,
    orgId: session.user.orgId,
    role: session.user.role,
  }
}

export function isAuthContext(val: any): val is AuthenticatedContext {
  return val && typeof val.orgId === 'string'
}

export function handleError(err: unknown): NextResponse {
  if (err instanceof ZodError) {
    return NextResponse.json({ error: 'Validation error', details: err.errors }, { status: 400 })
  }
  const msg = err instanceof Error ? err.message : 'Internal server error'
  console.error('[API Error]', err)
  return NextResponse.json({ error: msg }, { status: 500 })
}

export function sanitizeString(str: string): string {
  return str.trim().replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
}
