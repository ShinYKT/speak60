import { NextRequest, NextResponse } from 'next/server'
import { verifyMagicLinkToken } from '@/lib/magicLink'
import { db } from '@/lib/database'
import jwt from 'jsonwebtoken'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, anonymousId } = body
    
    if (!token) {
      return NextResponse.json(
        { error: 'Magic link token is required' },
        { status: 400 }
      )
    }
    
    // Verify magic link token
    const verification = verifyMagicLinkToken(token)
    if (!verification.valid || !verification.payload) {
      return NextResponse.json(
        { error: verification.error || 'Invalid magic link' },
        { status: 400 }
      )
    }
    
    const { email, type } = verification.payload
    
    // Find or create user in database
    let user = await db.getUserByEmail(email)
    const isNewUser = !user
    
    if (!user) {
      // Create new user
      user = await db.createOrUpdateUser({
        email,
        anonymousId: anonymousId || undefined
      })
      
      console.log('Created new user:', {
        id: user.id,
        email: email.replace(/(.{2}).*@/, '$1***@'),
        anonymousId: anonymousId ? 'linked' : 'none'
      })
    } else {
      // Update existing user
      user = await db.createOrUpdateUser({
        email,
        anonymousId: anonymousId && !user.anonymous_id ? anonymousId : user.anonymous_id
      })
    }
    
    // Generate authentication JWT
    const authToken = generateAuthToken(user)
    
    // TODO: In production, you would also:
    // 1. Migrate anonymous user data to authenticated user
    // 2. Update subscription records if any
    // 3. Send analytics events
    // 4. Update device fingerprinting
    
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.created_at,
        isNewUser
      },
      token: authToken,
      message: isNewUser 
        ? 'Account created successfully! Welcome to Speak60.'
        : 'Login successful! Welcome back.',
      metadata: {
        loginType: type,
        anonymousLinked: !!user.anonymous_id,
        timestamp: new Date().toISOString()
      }
    })
    
  } catch (error) {
    console.error('Magic link verification error:', error)
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    )
  }
}

// GET endpoint for token validation (without consuming it)
export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get('token')
    
    if (!token) {
      return NextResponse.json(
        { error: 'Token parameter is required' },
        { status: 400 }
      )
    }
    
    // Note: This doesn't consume the token, just validates it
    // We need to verify without marking as used
    try {
      const decoded = jwt.verify(token, process.env.MAGIC_LINK_JWT_SECRET || process.env.JWT_SECRET || 'your-magic-link-secret', {
        issuer: 'speak60-magic-link',
        audience: 'speak60-users'
      })
      
      return NextResponse.json({
        valid: true,
        payload: decoded,
        message: 'Magic link is valid and ready to use'
      })
    } catch (error) {
      return NextResponse.json({
        valid: false,
        error: 'Invalid or expired magic link'
      })
    }
    
  } catch (error) {
    console.error('Magic link validation error:', error)
    return NextResponse.json(
      { error: 'Validation failed' },
      { status: 500 }
    )
  }
}

// Generate authentication JWT token
function generateAuthToken(user: any): string {
  const payload = {
    userId: user.id,
    email: user.email,
    type: 'auth'
  }
  
  return jwt.sign(payload, process.env.JWT_SECRET || 'your-jwt-secret', {
    expiresIn: '30d', // 30 days
    issuer: 'speak60-auth',
    audience: 'speak60-app'
  })
}

// Health check endpoint
export async function OPTIONS() {
  return NextResponse.json({
    status: 'ok',
    service: 'magic-link-verifier',
    database: 'supabase',
    endpoints: {
      'POST /api/auth/verify-magic-link': 'Verify magic link and authenticate',
      'GET /api/auth/verify-magic-link?token=...': 'Validate magic link without consuming'
    }
  })
}