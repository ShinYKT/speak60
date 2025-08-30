import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'
import { stripe } from '@/lib/stripe'

export async function POST(request: NextRequest) {
  try {
    const { refundRequestId } = await request.json()
    
    if (!refundRequestId) {
      return NextResponse.json(
        { error: 'Refund request ID is required' },
        { status: 400 }
      )
    }
    
    // Get refund request details
    const refundRequest = await db.getRefundRequest(refundRequestId)
    if (!refundRequest) {
      return NextResponse.json(
        { error: 'Refund request not found' },
        { status: 404 }
      )
    }
    
    if (refundRequest.status !== 'pending') {
      return NextResponse.json(
        { error: 'Refund request is not in pending status' },
        { status: 400 }
      )
    }
    
    if (!stripe) {
      return NextResponse.json(
        { error: 'Stripe not configured' },
        { status: 500 }
      )
    }
    
    // Get the subscription from Stripe to find the latest charge
    const subscription = await stripe.subscriptions.retrieve(
      refundRequest.subscription.stripe_subscription_id
    )
    
    if (!subscription.latest_invoice) {
      return NextResponse.json(
        { error: 'No invoice found for subscription' },
        { status: 400 }
      )
    }
    
    // Get the invoice to find the payment intent
    const invoice = await stripe.invoices.retrieve(
      subscription.latest_invoice as string,
      { expand: ['payment_intent'] }
    )
    
    if (!invoice.payment_intent) {
      return NextResponse.json(
        { error: 'No payment intent found for invoice' },
        { status: 400 }
      )
    }
    
    const paymentIntent = invoice.payment_intent as any
    if (!paymentIntent.charges?.data?.[0]) {
      return NextResponse.json(
        { error: 'No charge found for payment' },
        { status: 400 }
      )
    }
    
    const chargeId = paymentIntent.charges.data[0].id
    
    // Update refund request status to 'approved' before processing
    await db.updateRefundRequestStatus(refundRequestId, 'approved')
    
    try {
      // Create refund in Stripe
      const refund = await stripe.refunds.create({
        charge: chargeId,
        amount: refundRequest.amount_cents,
        reason: 'requested_by_customer',
        metadata: {
          refund_request_id: refundRequestId,
          user_id: refundRequest.user_id,
          subscription_id: refundRequest.subscription_id,
          reason: refundRequest.reason
        }
      })
      
      // Process the refund request in database
      const processed = await db.processRefundRequest(
        refundRequestId, 
        refund.id, 
        'system'
      )
      
      if (!processed) {
        throw new Error('Failed to update database after refund')
      }
      
      return NextResponse.json({
        success: true,
        refund: {
          id: refund.id,
          amount: refund.amount,
          status: refund.status,
          created: refund.created
        },
        message: 'Refund processed successfully'
      })
      
    } catch (stripeError: any) {
      // Update refund request as failed
      await db.updateRefundRequestStatus(
        refundRequestId, 
        'failed', 
        stripeError.message || 'Stripe refund failed'
      )
      
      console.error('Stripe refund error:', stripeError)
      return NextResponse.json(
        { 
          error: 'Refund processing failed',
          details: stripeError.message || 'Unknown Stripe error'
        },
        { status: 500 }
      )
    }
    
  } catch (error) {
    console.error('Refund processing error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Get refund status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const refundRequestId = searchParams.get('id')
    
    if (!refundRequestId) {
      return NextResponse.json(
        { error: 'Refund request ID is required' },
        { status: 400 }
      )
    }
    
    const refundRequest = await db.getRefundRequest(refundRequestId)
    if (!refundRequest) {
      return NextResponse.json(
        { error: 'Refund request not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      refundRequest: {
        id: refundRequest.id,
        subscriptionId: refundRequest.subscription_id,
        reason: refundRequest.reason,
        reasonDetails: refundRequest.reason_details,
        amountCents: refundRequest.amount_cents,
        status: refundRequest.status,
        requestedAt: refundRequest.requested_at,
        processedAt: refundRequest.processed_at,
        stripeRefundId: refundRequest.stripe_refund_id,
        failureReason: refundRequest.failure_reason
      }
    })
    
  } catch (error) {
    console.error('Get refund status error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}