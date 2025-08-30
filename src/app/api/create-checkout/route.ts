import { NextRequest, NextResponse } from 'next/server'
import { createCheckoutSession, STRIPE_CONFIG, stripe } from '@/lib/stripe'

export async function POST(request: NextRequest) {
  try {
    // Check if Stripe is properly configured
    if (!stripe) {
      return NextResponse.json(
        { error: 'Stripe設定が未完了です。決済機能は現在利用できません。' },
        { status: 503 }
      )
    }
    const body = await request.json()
    const { 
      anonymousId, 
      email, 
      customerId,
      successUrl,
      cancelUrl 
    } = body
    
    if (!anonymousId && !customerId) {
      return NextResponse.json(
        { error: 'Anonymous ID or Customer ID is required' },
        { status: 400 }
      )
    }
    
    // Create checkout session
    const session = await createCheckoutSession({
      customerId,
      customerEmail: email,
      anonymousId,
      successUrl: successUrl || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002'}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: cancelUrl || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002'}/`
    })
    
    return NextResponse.json({
      success: true,
      sessionId: session.id,
      url: session.url,
      publicKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
      metadata: {
        amount: STRIPE_CONFIG.AMOUNT,
        currency: STRIPE_CONFIG.CURRENCY,
        productName: STRIPE_CONFIG.PRODUCT_NAME
      }
    })
    
  } catch (error) {
    console.error('Checkout creation error:', error)
    
    return NextResponse.json(
      { 
        error: 'Failed to create checkout session',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// GET endpoint for health check
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'stripe-checkout',
    features: {
      stripeEnabled: !!process.env.STRIPE_SECRET_KEY,
      publicKeyConfigured: !!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
      productAmount: STRIPE_CONFIG.AMOUNT,
      currency: STRIPE_CONFIG.CURRENCY
    }
  })
}