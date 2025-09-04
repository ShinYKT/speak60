import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { securityMiddleware, secureResponse } from '@/middleware/security'
import { logSecurityEvent, detectSuspiciousActivity, ThreatLevel } from '@/lib/security'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const user = session?.user
    
    if (!user || !user.email) {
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
    const whereClause: any = {
      userId: userId
    }
    
    if (eventType) {
      whereClause.eventType = eventType
    }

    const auditLogs = await prisma.securityAudit.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc'
      },
      skip: offset,
      take: limit
    })

    // Detect current threat level for user
    const threatLevel = await detectSuspiciousActivity(userId)

    return secureResponse({
      auditLogs: auditLogs,
      threatLevel: threatLevel,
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
    const session = await getServerSession(authOptions)
    const user = session?.user

    // Apply security middleware
    const securityCheck = await securityMiddleware(request, user?.id)
    if (securityCheck) return securityCheck

    const body = await request.json()
    const { eventType, details } = body

    if (!eventType) {
      return secureResponse({ error: 'eventType is required' }, 400)
    }

    // Log the security event
    await logSecurityEvent({
      eventType,
      userId: user?.id,
      ipAddress: request.headers.get('x-forwarded-for') || request.ip,
      userAgent: request.headers.get('user-agent'),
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