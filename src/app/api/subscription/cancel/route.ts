import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'
import { stripe } from '@/lib/stripe'
import { verifyJWTToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const { subscriptionId, cancelImmediately, cancellationReason } = await request.json()
    
    if (!subscriptionId) {
      return NextResponse.json(
        { error: 'Subscription ID is required' },
        { status: 400 }
      )
    }
    
    // Get authorization token
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Authorization token required' },
        { status: 401 }
      )
    }
    
    const token = authHeader.substring(7)
    const payload = await verifyJWTToken(token)
    
    if (!payload?.userId) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      )
    }
    
    // Get subscription details first
    const subscriptionDetails = await db.getSubscriptionDetails(payload.userId)
    if (!subscriptionDetails || subscriptionDetails.subscription_id !== subscriptionId) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      )
    }
    
    // Cancel in Stripe first
    if (stripe && subscriptionDetails.stripe_subscription_id) {
      try {
        if (cancelImmediately) {
          // Cancel immediately in Stripe
          await stripe.subscriptions.cancel(subscriptionDetails.stripe_subscription_id, {
            prorate: true // This will create a credit for unused time
          })
        } else {
          // Cancel at period end in Stripe
          await stripe.subscriptions.update(subscriptionDetails.stripe_subscription_id, {
            cancel_at_period_end: true,
            cancellation_details: {
              comment: cancellationReason || 'User requested cancellation'
            }
          })
        }
      } catch (stripeError: any) {
        console.error('Stripe cancellation error:', stripeError)
        return NextResponse.json(
          { 
            error: 'Failed to cancel subscription in Stripe',
            details: stripeError.message || 'Unknown Stripe error'
          },
          { status: 500 }
        )
      }
    }
    
    // Update subscription in database
    const result = await db.cancelSubscription({
      userId: payload.userId,
      subscriptionId,
      cancelImmediately: cancelImmediately || false,
      cancellationReason: cancellationReason || 'user_requested'
    })
    
    if (!result?.success) {
      return NextResponse.json(
        { error: result?.message || 'Failed to cancel subscription' },
        { status: 400 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: result.message,
      canceledAt: result.canceled_at,
      cancelAtPeriodEnd: result.cancel_at_period_end,
      subscriptionStatus: cancelImmediately ? 'canceled' : 'active_until_period_end'
    })
    
  } catch (error) {
    console.error('Cancel subscription error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Reactivate canceled subscription (only if not past period end)
export async function PATCH(request: NextRequest) {
  try {
    const { subscriptionId } = await request.json()
    
    if (!subscriptionId) {
      return NextResponse.json(
        { error: 'Subscription ID is required' },
        { status: 400 }
      )
    }
    
    // Get authorization token
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Authorization token required' },
        { status: 401 }
      )
    }
    
    const token = authHeader.substring(7)
    const payload = await verifyJWTToken(token)
    
    if (!payload?.userId) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      )
    }
    
    // Get subscription details first
    const subscriptionDetails = await db.getSubscriptionDetails(payload.userId)
    if (!subscriptionDetails || subscriptionDetails.subscription_id !== subscriptionId) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      )
    }
    
    // Reactivate in Stripe first
    if (stripe && subscriptionDetails.stripe_subscription_id) {
      try {
        await stripe.subscriptions.update(subscriptionDetails.stripe_subscription_id, {
          cancel_at_period_end: false
        })
      } catch (stripeError: any) {
        console.error('Stripe reactivation error:', stripeError)
        return NextResponse.json(
          { 
            error: 'Failed to reactivate subscription in Stripe',
            details: stripeError.message || 'Unknown Stripe error'
          },
          { status: 500 }
        )
      }
    }
    
    // Reactivate in database
    const result = await db.reactivateSubscription(payload.userId, subscriptionId)
    
    if (!result?.success) {
      return NextResponse.json(
        { error: result?.message || 'Failed to reactivate subscription' },
        { status: 400 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: result.message,
      subscriptionStatus: 'active'
    })
    
  } catch (error) {
    console.error('Reactivate subscription error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}