import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { securityMiddleware, secureResponse } from '@/middleware/security'
import { securityMonitoringService } from '@/lib/securityMonitoring'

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
    const status = url.searchParams.get('status') || 'active'
    const limit = parseInt(url.searchParams.get('limit') || '50')
    const offset = parseInt(url.searchParams.get('offset') || '0')

    // Get alerts from database
    let query = supabase
      .from('security_alerts')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status !== 'all') {
      query = query.eq('status', status)
    }

    const { data: alerts, error } = await query

    if (error) {
      throw error
    }

    // Parse JSON fields
    const processedAlerts = alerts?.map(alert => ({
      ...alert,
      indicators: JSON.parse(alert.indicators || '[]'),
      affected_users: alert.affected_users || []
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
      updateData.resolved_at = new Date().toISOString()
    }

    const { data: updatedAlert, error } = await supabase
      .from('security_alerts')
      .update(updateData)
      .eq('id', alert_id)
      .select()
      .single()

    if (error) {
      throw error
    }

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