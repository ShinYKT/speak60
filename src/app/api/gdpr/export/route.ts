import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { securityMiddleware, secureResponse } from '@/middleware/security'
import { exportUserData, logSecurityEvent } from '@/lib/security'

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

    // Export user data
    const userData = await exportUserData(user.id)

    // Log the data export request
    await logSecurityEvent({
      event_type: 'gdpr_data_export',
      user_id: user.id,
      ip_address: request.headers.get('x-forwarded-for') || request.ip,
      user_agent: request.headers.get('user-agent'),
      details: { 
        data_types: Object.keys(userData),
        total_records: Object.values(userData).reduce((sum, arr) => 
          sum + (Array.isArray(arr) ? arr.length : 1), 0
        )
      }
    })

    return secureResponse({
      user_data: userData,
      export_date: new Date().toISOString(),
      format: 'json'
    })

  } catch (error) {
    console.error('GDPR export API error:', error)
    
    await logSecurityEvent({
      event_type: 'gdpr_export_error',
      user_id: (await createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        {
          cookies: {
            getAll: () => cookies().getAll().map(({ name, value }) => ({ name, value })),
            setAll: () => {}
          }
        }
      ).auth.getUser()).data.user?.id,
      ip_address: request.headers.get('x-forwarded-for') || request.ip,
      user_agent: request.headers.get('user-agent'),
      details: { 
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    })

    return secureResponse(
      { error: 'Failed to export user data' },
      500
    )
  }
}