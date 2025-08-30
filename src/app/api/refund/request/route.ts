import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'
import { verifyJWTToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const { subscriptionId, reason, reasonDetails } = await request.json()
    
    if (!subscriptionId || !reason) {
      return NextResponse.json(
        { error: 'Subscription ID and reason are required' },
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
    
    // Check if user owns the subscription
    const subscription = await db.getSubscriptionByUserId(payload.userId)
    if (!subscription || subscription.id !== subscriptionId) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      )
    }
    
    // Check refund eligibility
    const eligible = await db.checkRefundEligibility(subscriptionId)
    if (!eligible) {
      return NextResponse.json(
        { 
          error: 'Refund not eligible',
          details: 'Refund requests must be made within 7 days of subscription, and no existing refund can be pending or completed.'
        },
        { status: 400 }
      )
    }
    
    // Create refund request
    const result = await db.createRefundRequest({
      userId: payload.userId,
      subscriptionId,
      reason,
      reasonDetails
    })
    
    if (!result?.eligible) {
      return NextResponse.json(
        { error: result?.message || 'Failed to create refund request' },
        { status: 400 }
      )
    }
    
    // Get the created refund request details
    const refundRequest = await db.getRefundRequest(result.request_id)
    
    return NextResponse.json({
      success: true,
      refundRequest: {
        id: refundRequest.id,
        subscriptionId: refundRequest.subscription_id,
        reason: refundRequest.reason,
        reasonDetails: refundRequest.reason_details,
        amountCents: refundRequest.amount_cents,
        status: refundRequest.status,
        requestedAt: refundRequest.requested_at
      },
      message: result.message
    })
    
  } catch (error) {
    console.error('Refund request error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Get user's refund requests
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
    
    const refundRequests = await db.getUserRefundRequests(payload.userId, 10)
    
    return NextResponse.json({
      success: true,
      refundRequests: refundRequests.map(req => ({
        id: req.id,
        subscriptionId: req.subscription_id,
        reason: req.reason,
        reasonDetails: req.reason_details,
        amountCents: req.amount_cents,
        status: req.status,
        requestedAt: req.requested_at,
        processedAt: req.processed_at,
        daysSinceSubscription: req.days_since_subscription
      }))
    })
    
  } catch (error) {
    console.error('Get refund requests error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}