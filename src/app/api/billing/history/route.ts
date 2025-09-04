import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '12')
    const userId = searchParams.get('userId')
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }
    
    // Get billing history (for now using mock data since database tables don't exist yet)
    let billingHistory: any[] = []
    
    try {
      billingHistory = await db.getUserBillingHistory(userId, limit)
    } catch (error) {
      console.error('Database query failed, returning empty billing history:', error)
      // Return empty array if database function doesn't exist yet
      billingHistory = []
    }
    
    // Format billing history for frontend
    const formattedHistory = billingHistory.map(record => ({
      id: record.id,
      stripeInvoiceId: record.stripe_invoice_id,
      amount: {
        cents: record.amount_cents,
        formatted: formatAmount(record.amount_cents)
      },
      status: record.status,
      billingDate: record.billing_date,
      period: {
        start: record.period_start,
        end: record.period_end
      },
      description: record.description,
      paymentMethod: record.payment_method_type ? {
        type: record.payment_method_type,
        brand: record.payment_method_brand,
        last4: record.payment_method_last4
      } : null,
      invoice: {
        number: record.invoice_number,
        pdfUrl: record.invoice_pdf_url
      },
      createdAt: record.created_at
    }))
    
    return NextResponse.json({
      success: true,
      billingHistory: formattedHistory,
      total: billingHistory.length
    })
    
  } catch (error) {
    console.error('Get billing history error:', error)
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
export const dynamic = 'force-dynamic'
