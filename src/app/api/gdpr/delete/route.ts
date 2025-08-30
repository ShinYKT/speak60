import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { securityMiddleware, secureResponse } from '@/middleware/security'
import { logSecurityEvent } from '@/lib/security'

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
    const { confirmation_code, reason } = body

    // In production, require email confirmation code
    if (!confirmation_code || confirmation_code !== 'CONFIRM_DELETE') {
      return secureResponse({ 
        error: 'Confirmation code required. Please confirm you want to permanently delete all your data.' 
      }, 400)
    }

    // Log the deletion request first
    await logSecurityEvent({
      event_type: 'gdpr_data_deletion_request',
      user_id: user.id,
      ip_address: request.headers.get('x-forwarded-for') || request.ip,
      user_agent: request.headers.get('user-agent'),
      details: { reason }
    })

    try {
      // Delete user data in order (respecting foreign key constraints)
      
      // 1. Delete attempts and audio files
      await supabase.from('attempts').delete().eq('user_id', user.id)
      await supabase.from('audio_files').delete().eq('user_id', user.id)
      
      // 2. Delete billing history
      await supabase.from('billing_history').delete().eq('user_id', user.id)
      
      // 3. Delete security audit logs (optional - might want to keep for legal reasons)
      await supabase.from('security_audit').delete().eq('user_id', user.id)
      
      // 4. Delete rate limits
      await supabase.from('rate_limits').delete().eq('user_id', user.id)
      
      // 5. Delete GDPR consent records
      await supabase.from('data_consent').delete().eq('user_id', user.id)
      
      // 6. Delete subscriptions (this should also cancel in Stripe)
      const { data: subscriptions } = await supabase
        .from('subscriptions')
        .select('stripe_subscription_id')
        .eq('user_id', user.id)

      if (subscriptions) {
        // Cancel Stripe subscriptions
        const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)
        for (const sub of subscriptions) {
          if (sub.stripe_subscription_id) {
            try {
              await stripe.subscriptions.cancel(sub.stripe_subscription_id)
            } catch (stripeError) {
              console.error('Failed to cancel Stripe subscription:', stripeError)
            }
          }
        }
      }
      
      await supabase.from('subscriptions').delete().eq('user_id', user.id)
      
      // 7. Finally delete the user record
      await supabase.from('users').delete().eq('id', user.id)
      
      // 8. Delete from Supabase Auth
      await supabase.auth.admin.deleteUser(user.id)

      // Log successful deletion
      await logSecurityEvent({
        event_type: 'gdpr_data_deletion_completed',
        user_id: null, // User no longer exists
        ip_address: request.headers.get('x-forwarded-for') || request.ip,
        user_agent: request.headers.get('user-agent'),
        details: { 
          deleted_user_id: user.id,
          reason,
          tables_affected: [
            'users', 'attempts', 'audio_files', 'billing_history',
            'security_audit', 'rate_limits', 'data_consent', 'subscriptions'
          ]
        }
      })

      return secureResponse({
        success: true,
        message: 'All user data has been permanently deleted',
        deletion_date: new Date().toISOString()
      })

    } catch (deletionError) {
      // Log failed deletion
      await logSecurityEvent({
        event_type: 'gdpr_data_deletion_failed',
        user_id: user.id,
        ip_address: request.headers.get('x-forwarded-for') || request.ip,
        user_agent: request.headers.get('user-agent'),
        details: { 
          reason,
          error: deletionError instanceof Error ? deletionError.message : 'Unknown error'
        }
      })

      throw deletionError
    }

  } catch (error) {
    console.error('GDPR deletion API error:', error)
    
    return secureResponse(
      { error: 'Failed to delete user data. Please contact support.' },
      500
    )
  }
}