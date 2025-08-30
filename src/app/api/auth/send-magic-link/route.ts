import { NextRequest, NextResponse } from 'next/server'
import { 
  generateMagicLink, 
  checkRateLimit, 
  validateEmail,
  getMagicLinkStats 
} from '@/lib/magicLink'
import { sendMagicLinkEmail, sendWelcomeEmail, testEmailService } from '@/lib/emailService'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, type = 'login', redirectTo } = body
    
    // Validate email
    const emailValidation = validateEmail(email)
    if (!emailValidation.valid) {
      return NextResponse.json(
        { error: emailValidation.error },
        { status: 400 }
      )
    }
    
    // Check rate limiting
    const rateLimit = checkRateLimit(email)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { 
          error: rateLimit.error,
          retryAfter: Math.ceil((rateLimit.resetTime - Date.now()) / 1000)
        },
        { status: 429 }
      )
    }
    
    // Test email service configuration
    const emailTest = await testEmailService()
    if (!emailTest.configured) {
      console.error('Email service not configured:', emailTest.error)
      return NextResponse.json(
        { error: 'Email service temporarily unavailable' },
        { status: 503 }
      )
    }
    
    // Generate magic link
    const magicLink = generateMagicLink({
      email,
      type: type as 'login' | 'signup' | 'password_reset',
      redirectTo
    })
    
    // Send appropriate email based on type
    let emailResult
    if (type === 'signup') {
      // For new users, send welcome email with login link
      emailResult = await sendWelcomeEmail({
        email,
        loginLink: magicLink
      })
    } else {
      // For existing users, send magic link email
      emailResult = await sendMagicLinkEmail({
        email,
        magicLink
      })
    }
    
    if (!emailResult.success) {
      console.error('Failed to send magic link email:', emailResult.error)
      return NextResponse.json(
        { error: 'Failed to send email. Please try again.' },
        { status: 500 }
      )
    }
    
    // Log successful magic link send (for monitoring)
    console.log('Magic link sent:', {
      email: email.replace(/(.{2}).*@/, '$1***@'), // Partially mask email for privacy
      type,
      messageId: emailResult.messageId,
      remaining: rateLimit.remaining
    })
    
    return NextResponse.json({
      success: true,
      message: type === 'signup' 
        ? 'Welcome email sent! Check your inbox for the login link.'
        : 'Magic link sent! Check your inbox.',
      email: email.replace(/(.{2}).*@/, '$1***@'), // Partially mask email
      remaining: rateLimit.remaining,
      expiresIn: 15 * 60 // 15 minutes in seconds
    })
    
  } catch (error) {
    console.error('Send magic link error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET endpoint for status/health check
export async function GET() {
  try {
    const emailTest = await testEmailService()
    const stats = getMagicLinkStats()
    
    return NextResponse.json({
      status: 'ok',
      service: 'magic-link-sender',
      emailService: {
        configured: emailTest.configured,
        provider: emailTest.provider,
        error: emailTest.error
      },
      stats,
      rateLimit: {
        maxPerHour: 3,
        windowMinutes: 60
      }
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Service health check failed' },
      { status: 500 }
    )
  }
}