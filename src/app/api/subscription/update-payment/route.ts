import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'
import { stripe } from '@/lib/stripe'
import { verifyJWTToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const { paymentMethodId } = await request.json()
    
    if (!paymentMethodId) {
      return NextResponse.json(
        { error: 'Payment method ID is required' },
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
    
    if (!stripe) {
      return NextResponse.json(
        { error: 'Payment processing not available' },
        { status: 500 }
      )
    }
    
    // Get subscription details
    const subscriptionDetails = await db.getSubscriptionDetails(payload.userId)
    if (!subscriptionDetails || !subscriptionDetails.stripe_customer_id) {
      return NextResponse.json(
        { error: 'No active subscription found' },
        { status: 404 }
      )
    }
    
    try {
      // Attach payment method to customer
      await stripe.paymentMethods.attach(paymentMethodId, {
        customer: subscriptionDetails.stripe_customer_id
      })
      
      // Update customer's default payment method
      await stripe.customers.update(subscriptionDetails.stripe_customer_id, {
        invoice_settings: {
          default_payment_method: paymentMethodId
        }
      })
      
      // Update subscription's default payment method
      await stripe.subscriptions.update(subscriptionDetails.stripe_subscription_id, {
        default_payment_method: paymentMethodId
      })
      
      // Get updated payment method details
      const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId)
      
      const paymentMethodInfo = {
        id: paymentMethod.id,
        type: paymentMethod.type,
        card: paymentMethod.card ? {
          brand: paymentMethod.card.brand,
          last4: paymentMethod.card.last4,
          expMonth: paymentMethod.card.exp_month,
          expYear: paymentMethod.card.exp_year
        } : null
      }
      
      return NextResponse.json({
        success: true,
        paymentMethod: paymentMethodInfo,
        message: 'Payment method updated successfully'
      })
      
    } catch (stripeError: any) {
      console.error('Stripe payment method update error:', stripeError)
      return NextResponse.json(
        { 
          error: 'Failed to update payment method',
          details: stripeError.message || 'Unknown Stripe error'
        },
        { status: 500 }
      )
    }
    
  } catch (error) {
    console.error('Update payment method error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Get current payment methods
export async function GET(request: NextRequest) {
  try {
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
    
    if (!stripe) {
      return NextResponse.json(
        { error: 'Payment processing not available' },
        { status: 500 }
      )
    }
    
    // Get subscription details
    const subscriptionDetails = await db.getSubscriptionDetails(payload.userId)
    if (!subscriptionDetails || !subscriptionDetails.stripe_customer_id) {
      return NextResponse.json(
        { error: 'No active subscription found' },
        { status: 404 }
      )
    }
    
    try {
      // Get customer's payment methods
      const paymentMethods = await stripe.paymentMethods.list({
        customer: subscriptionDetails.stripe_customer_id,
        type: 'card'
      })
      
      // Get customer details to find default payment method
      const customer = await stripe.customers.retrieve(subscriptionDetails.stripe_customer_id) as any
      const defaultPaymentMethodId = customer.invoice_settings?.default_payment_method
      
      const formattedPaymentMethods = paymentMethods.data.map(pm => ({
        id: pm.id,
        type: pm.type,
        isDefault: pm.id === defaultPaymentMethodId,
        card: pm.card ? {
          brand: pm.card.brand,
          last4: pm.card.last4,
          expMonth: pm.card.exp_month,
          expYear: pm.card.exp_year
        } : null,
        created: pm.created
      }))
      
      return NextResponse.json({
        success: true,
        paymentMethods: formattedPaymentMethods,
        defaultPaymentMethodId
      })
      
    } catch (stripeError: any) {
      console.error('Stripe get payment methods error:', stripeError)
      return NextResponse.json(
        { 
          error: 'Failed to retrieve payment methods',
          details: stripeError.message || 'Unknown Stripe error'
        },
        { status: 500 }
      )
    }
    
  } catch (error) {
    console.error('Get payment methods error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}