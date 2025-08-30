import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { securityMiddleware, secureResponse } from '@/middleware/security'
import { logSecurityEvent, detectSuspiciousActivity, ThreatLevel } from '@/lib/security'

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll: () => cookies().getAll().map(({ name, value }) => ({ name, value })),
          setAll: () => {}
        }
      }
    )

    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return secureResponse({ error: 'Unauthorized' }, 401)
    }

    // Apply security middleware
    const securityCheck = await securityMiddleware(request, user.id)
    if (securityCheck) return securityCheck

    // Get query parameters
    const url = new URL(request.url)
    const userId = url.searchParams.get('user_id') || user.id
    const eventType = url.searchParams.get('event_type')
    const limit = parseInt(url.searchParams.get('limit') || '50')
    const offset = parseInt(url.searchParams.get('offset') || '0')

    // Only allow users to see their own audit logs unless they're admin
    // For now, we'll just allow users to see their own logs
    if (userId !== user.id) {
      return secureResponse({ error: 'Forbidden' }, 403)
    }

    // Get audit logs
    let query = supabase
      .from('security_audit')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (eventType) {
      query = query.eq('event_type', eventType)
    }

    const { data: auditLogs, error } = await query

    if (error) {
      throw error
    }

    // Detect current threat level for user
    const threatLevel = await detectSuspiciousActivity(userId)

    return secureResponse({
      audit_logs: auditLogs,
      threat_level: threatLevel,
      pagination: {
        limit,
        offset,
        total: auditLogs?.length || 0
      }
    })

  } catch (error) {
    console.error('Security audit API error:', error)
    return secureResponse(
      { error: 'Internal server error' },
      500
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll: () => cookies().getAll().map(({ name, value }) => ({ name, value })),
          setAll: () => {}
        }
      }
    )

    const { data: { user } } = await supabase.auth.getUser()

    // Apply security middleware
    const securityCheck = await securityMiddleware(request, user?.id)
    if (securityCheck) return securityCheck

    const body = await request.json()
    const { event_type, details } = body

    if (!event_type) {
      return secureResponse({ error: 'event_type is required' }, 400)
    }

    // Log the security event
    await logSecurityEvent({
      event_type,
      user_id: user?.id,
      ip_address: request.headers.get('x-forwarded-for') || request.ip,
      user_agent: request.headers.get('user-agent'),
      details
    })

    return secureResponse({ success: true })

  } catch (error) {
    console.error('Security audit POST API error:', error)
    return secureResponse(
      { error: 'Internal server error' },
      500
    )
  }
}