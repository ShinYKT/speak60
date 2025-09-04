import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { securityMiddleware, secureResponse } from '@/middleware/security'
import { securityMonitoringService } from '@/lib/securityMonitoring'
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
    const status = url.searchParams.get('status') || 'active'
    const limit = parseInt(url.searchParams.get('limit') || '50')
    const offset = parseInt(url.searchParams.get('offset') || '0')

    // Get alerts from database
    const whereClause: any = {}
    if (status !== 'all') {
      whereClause.status = status
    }

    const alerts = await prisma.securityAlert.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc'
      },
      skip: offset,
      take: limit
    })

    // Parse JSON fields
    const processedAlerts = alerts?.map(alert => ({
      ...alert,
      indicators: alert.indicators ? JSON.parse(JSON.stringify(alert.indicators)) : [],
      affectedUsers: alert.affectedUsers || []
    })) || []

    return secureResponse({
      alerts: processedAlerts,
      pagination: {
        limit,
        offset,
        total: processedAlerts.length
      }
    })

  } catch (error) {
    console.error('Security alerts GET API error:', error)
    return secureResponse(
      { error: 'Failed to retrieve security alerts' },
      500
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const user = session?.user
    
    if (!user || !user.email) {
      return secureResponse({ error: 'Unauthorized' }, 401)
    }

    // Apply security middleware
    const securityCheck = await securityMiddleware(request, user.id)
    if (securityCheck) return securityCheck

    const body = await request.json()
    const { alert_id, action, resolution } = body

    if (!alert_id || !action) {
      return secureResponse({ 
        error: 'Missing required fields: alert_id, action' 
      }, 400)
    }

    const validActions = ['acknowledge', 'resolve', 'false_positive']
    if (!validActions.includes(action)) {
      return secureResponse({ 
        error: `Invalid action. Must be one of: ${validActions.join(', ')}` 
      }, 400)
    }

    // Update alert status
    let status = action === 'acknowledge' ? 'acknowledged' : 
                action === 'resolve' ? 'resolved' : 'false_positive'

    const updateData: any = { status }
    
    if (action === 'resolve' || action === 'false_positive') {
      updateData.resolvedAt = new Date()
    }

    const updatedAlert = await prisma.securityAlert.update({
      where: {
        id: alert_id
      },
      data: updateData
    })

    // Use monitoring service to log resolution
    if (action === 'resolve' && resolution) {
      await securityMonitoringService.resolveAlert(alert_id, resolution)
    }

    return secureResponse({
      success: true,
      alert: updatedAlert,
      message: `Alert ${action}d successfully`
    })

  } catch (error) {
    console.error('Security alerts PATCH API error:', error)
    return secureResponse(
      { error: 'Failed to update security alert' },
      500
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const user = session?.user
    
    if (!user || !user.email) {
      return secureResponse({ error: 'Unauthorized' }, 401)
    }

    // Apply security middleware
    const securityCheck = await securityMiddleware(request, user.id)
    if (securityCheck) return securityCheck

    const body = await request.json()
    const { action } = body

    if (action === 'run_monitoring_checks') {
      // Trigger immediate monitoring check
      await securityMonitoringService.runMonitoringChecks()
      
      return secureResponse({
        success: true,
        message: 'Security monitoring checks completed'
      })
    }

    return secureResponse({ error: 'Invalid action' }, 400)

  } catch (error) {
    console.error('Security alerts POST API error:', error)
    return secureResponse(
      { error: 'Failed to process security alert request' },
      500
    )
  }
}