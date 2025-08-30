import { NextRequest, NextResponse } from 'next/server'
import { checkAnonymousFreeAttempt } from '@/lib/database'
import { headers } from 'next/headers'

export async function POST(request: NextRequest) {
  try {
    const { anonymousId, fingerprint } = await request.json()
    
    if (!anonymousId) {
      return NextResponse.json(
        { error: 'Anonymous ID is required' },
        { status: 400 }
      )
    }
    
    // Get client IP
    const headersList = headers()
    const forwarded = headersList.get('x-forwarded-for')
    const realIP = headersList.get('x-real-ip')
    const ipAddress = forwarded 
      ? forwarded.split(',')[0].trim() 
      : realIP || 'unknown'
    
    // Check if user can make free attempt
    const canAttempt = await checkAnonymousFreeAttempt({
      anonymousId,
      fingerprint,
      ipAddress
    })
    
    return NextResponse.json({
      canAttempt,
      anonymousId,
      fingerprint,
      ipAddress,
      message: canAttempt 
        ? 'Free attempt available' 
        : 'Free attempt limit exceeded'
    })
    
  } catch (error) {
    console.error('Error checking attempt limit:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET endpoint for debugging
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const anonymousId = searchParams.get('anonymousId')
  const fingerprint = searchParams.get('fingerprint')
  
  if (!anonymousId) {
    return NextResponse.json(
      { error: 'anonymousId parameter is required' },
      { status: 400 }
    )
  }
  
  try {
    const headersList = headers()
    const forwarded = headersList.get('x-forwarded-for')
    const realIP = headersList.get('x-real-ip')
    const ipAddress = forwarded 
      ? forwarded.split(',')[0].trim() 
      : realIP || 'unknown'
    
    const canAttempt = await checkAnonymousFreeAttempt({
      anonymousId,
      fingerprint: fingerprint || undefined,
      ipAddress
    })
    
    return NextResponse.json({
      canAttempt,
      anonymousId,
      fingerprint,
      ipAddress,
      headers: {
        'x-forwarded-for': forwarded,
        'x-real-ip': realIP
      }
    })
    
  } catch (error) {
    console.error('Error in GET /api/attempt/check:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}