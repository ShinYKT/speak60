import { NextResponse } from 'next/server'
import { db } from '@/lib/database'

export async function GET() {
  try {
    const reasons = await db.getRefundReasons()
    
    return NextResponse.json({
      success: true,
      reasons: reasons.map(reason => ({
        code: reason.reason_code,
        text: reason.display_text,
        sortOrder: reason.sort_order
      }))
    })
    
  } catch (error) {
    console.error('Get refund reasons error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}