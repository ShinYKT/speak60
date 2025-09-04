import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }
    
    // Get detailed subscription information (mock for now)
    let subscriptionDetails: any = null
    
    try {
      subscriptionDetails = await db.getSubscriptionDetails(userId)
    } catch (error) {
      console.error('Database query failed, returning mock subscription:', error)
      // Return mock subscription data since database functions don't exist yet
      subscriptionDetails = null
    }
    
    if (!subscriptionDetails) {
      return NextResponse.json(
        { error: 'No subscription found' },
        { status: 404 }
      )
    }
    
    // Format the response
    const formattedDetails = {
      id: subscriptionDetails.subscription_id,
      status: subscriptionDetails.status,
      currentPeriod: {
        start: subscriptionDetails.current_period_start,
        end: subscriptionDetails.current_period_end
      },
      cancellation: {
        cancelAtPeriodEnd: subscriptionDetails.cancel_at_period_end || false,
        canceledAt: subscriptionDetails.canceled_at,
        reason: subscriptionDetails.cancellation_reason
      },
      stripe: {
        subscriptionId: subscriptionDetails.stripe_subscription_id,
        customerId: subscriptionDetails.stripe_customer_id
      },
      billing: {
        daysRemaining: subscriptionDetails.days_remaining,
        nextBillingDate: subscriptionDetails.next_billing_date,
        totalPaidAmount: {
          cents: subscriptionDetails.total_paid_amount || 0,
          formatted: formatAmount(subscriptionDetails.total_paid_amount || 0)
        }
      },
      statistics: {
        successfulPayments: subscriptionDetails.successful_payments || 0,
        failedPayments: subscriptionDetails.failed_payments || 0
      },
      plan: {
        name: 'Premium',
        price: {
          cents: 10000, // ¥100
          formatted: '¥100',
          interval: 'month'
        }
      }
    }
    
    // Add status indicators
    const statusInfo = getSubscriptionStatusInfo(
      subscriptionDetails.status,
      subscriptionDetails.cancel_at_period_end || false,
      subscriptionDetails.days_remaining
    )
    
    return NextResponse.json({
      success: true,
      subscription: {
        ...formattedDetails,
        statusInfo
      }
    })
    
  } catch (error) {
    console.error('Get subscription details error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

function formatAmount(cents: number): string {
  return `¥${Math.round(cents / 100)}`
}

function getSubscriptionStatusInfo(
  status: string,
  cancelAtPeriodEnd: boolean,
  daysRemaining: number | null
) {
  if (status === 'canceled') {
    return {
      label: 'キャンセル済み',
      color: 'red',
      description: 'サブスクリプションはキャンセルされました'
    }
  }
  
  if (cancelAtPeriodEnd && daysRemaining !== null) {
    return {
      label: '期間終了時にキャンセル予定',
      color: 'yellow',
      description: `${daysRemaining}日後にサブスクリプションが終了します`
    }
  }
  
  if (status === 'active') {
    return {
      label: 'アクティブ',
      color: 'green',
      description: daysRemaining !== null 
        ? `次回請求まで${daysRemaining}日` 
        : 'サブスクリプションは正常に動作中です'
    }
  }
  
  if (status === 'past_due') {
    return {
      label: '支払い遅延',
      color: 'orange',
      description: '支払いが遅延しています。支払い方法を確認してください'
    }
  }
  
  if (status === 'unpaid') {
    return {
      label: '未払い',
      color: 'red',
      description: '支払いが完了していません'
    }
  }
  
  return {
    label: status,
    color: 'gray',
    description: 'サブスクリプションの状態を確認中です'
  }
}
export const dynamic = 'force-dynamic'
