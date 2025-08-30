import { NextRequest, NextResponse } from 'next/server'
import { 
  generateMagicLink, 
  verifyMagicLinkToken,
  validateEmail 
} from '@/lib/magicLink'

// Test endpoint to generate and verify magic links without email
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, type = 'login', action = 'generate' } = body
    
    if (action === 'generate') {
      // Validate email
      const emailValidation = validateEmail(email)
      if (!emailValidation.valid) {
        return NextResponse.json(
          { error: emailValidation.error },
          { status: 400 }
        )
      }
      
      // Generate magic link
      const magicLink = generateMagicLink({
        email,
        type,
        redirectTo: '/?test=magic-link-success'
      })
      
      // Extract token from the URL for testing
      const url = new URL(magicLink)
      const token = url.searchParams.get('token')
      
      return NextResponse.json({
        success: true,
        magicLink,
        token, // For testing purposes
        message: `Magic link generated for ${email}`,
        instructions: 'In production, this link would be sent via email. For testing, you can copy the magicLink URL and visit it in your browser.',
        expiresIn: '15 minutes'
      })
      
    } else if (action === 'verify') {
      const { token } = body
      
      if (!token) {
        return NextResponse.json(
          { error: 'Token is required for verification' },
          { status: 400 }
        )
      }
      
      // Verify the token
      const verification = verifyMagicLinkToken(token)
      
      return NextResponse.json({
        verification,
        message: verification.valid 
          ? 'Magic link is valid and ready to use'
          : 'Magic link is invalid or expired'
      })
    }
    
    return NextResponse.json(
      { error: 'Invalid action. Use "generate" or "verify"' },
      { status: 400 }
    )
    
  } catch (error) {
    console.error('Test magic link error:', error)
    return NextResponse.json(
      { error: 'Test failed' },
      { status: 500 }
    )
  }
}

// GET endpoint to show test instructions
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'magic-link-tester',
    instructions: {
      'Generate Magic Link': {
        method: 'POST',
        endpoint: '/api/auth/test-magic-link',
        body: {
          email: 'test@example.com',
          type: 'login',
          action: 'generate'
        }
      },
      'Verify Magic Link': {
        method: 'POST',
        endpoint: '/api/auth/test-magic-link',
        body: {
          token: 'your-jwt-token-here',
          action: 'verify'
        }
      }
    },
    note: 'This endpoint is for testing magic link functionality without email service setup'
  })
}