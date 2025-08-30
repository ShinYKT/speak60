import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { db } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    const cookieStore = cookies()
    
    // Create Supabase client for server-side auth
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
          set(name: string, value: string, options: any) {
            cookieStore.set({ name, value, ...options })
          },
          remove(name: string, options: any) {
            cookieStore.set({ name, value: '', ...options })
          },
        },
      }
    )

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get user subscription from database
    const subscription = await db.getSubscriptionByUserId(user.id)

    if (!subscription) {
      return NextResponse.json(
        { error: 'No subscription found' },
        { status: 404 }
      )
    }

    // Check refund eligibility
    let refundEligible = false
    try {
      refundEligible = await db.checkRefundEligibility(subscription.id)
    } catch (error) {
      console.error('Failed to check refund eligibility:', error)
      // Don't fail the entire request if refund check fails
    }

    // Calculate days since subscription
    const daysSinceSubscription = Math.floor(
      (Date.now() - new Date(subscription.created_at).getTime()) / (1000 * 60 * 60 * 24)
    )

    // Return subscription data
    return NextResponse.json({
      subscription: {
        id: subscription.id,
        status: subscription.status,
        current_period_start: subscription.current_period_start,
        current_period_end: subscription.current_period_end,
        stripe_subscription_id: subscription.stripe_subscription_id,
        stripe_customer_id: subscription.stripe_customer_id,
        created_at: subscription.created_at,
        updated_at: subscription.updated_at,
        refund_requested_at: subscription.refund_requested_at,
        refund_completed_at: subscription.refund_completed_at,
        refund_eligible: refundEligible,
        days_since_subscription: daysSinceSubscription
      },
      user: {
        id: user.id,
        email: user.email
      }
    })

  } catch (error) {
    console.error('Subscription status error:', error)
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch subscription status',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Handle preflight OPTIONS requests
export async function OPTIONS() {
  return NextResponse.json(
    {},
    {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    }
  )
}