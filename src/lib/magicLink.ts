import crypto from 'crypto'
import jwt from 'jsonwebtoken'

// Magic link configuration
export const MAGIC_LINK_CONFIG = {
  // Token expiry: 15 minutes
  TOKEN_EXPIRY: 15 * 60, // 15 minutes in seconds
  
  // JWT secret for magic links (different from regular auth)
  JWT_SECRET: process.env.MAGIC_LINK_JWT_SECRET || process.env.JWT_SECRET || 'your-magic-link-secret',
  
  // Base URL for magic links
  BASE_URL: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002',
  
  // Magic link path
  MAGIC_LINK_PATH: '/auth/verify',
  
  // Rate limiting: max 3 magic links per email per hour
  RATE_LIMIT_MAX: 3,
  RATE_LIMIT_WINDOW: 60 * 60 * 1000, // 1 hour
}

// Magic link token payload
export interface MagicLinkPayload {
  email: string
  type: 'login' | 'signup' | 'password_reset'
  iat?: number
  exp?: number
  nonce?: string // Random nonce to prevent replay attacks
}

// Rate limiting storage (in production, use Redis or database)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

// Used tokens storage (prevent replay attacks)
const usedTokens = new Set<string>()

// Generate a secure magic link token
export function generateMagicLinkToken(params: {
  email: string
  type: 'login' | 'signup' | 'password_reset'
}): string {
  const { email, type } = params
  
  // Generate random nonce for replay attack prevention
  const nonce = crypto.randomBytes(16).toString('hex')
  
  const payload: MagicLinkPayload = {
    email: email.toLowerCase().trim(),
    type,
    nonce
  }
  
  // Sign JWT token
  const token = jwt.sign(payload, MAGIC_LINK_CONFIG.JWT_SECRET, {
    expiresIn: MAGIC_LINK_CONFIG.TOKEN_EXPIRY,
    issuer: 'speak60-magic-link',
    audience: 'speak60-users'
  })
  
  return token
}

// Verify magic link token
export function verifyMagicLinkToken(token: string): {
  valid: boolean
  payload?: MagicLinkPayload
  error?: string
} {
  try {
    // Check if token was already used
    if (usedTokens.has(token)) {
      return {
        valid: false,
        error: 'Magic link has already been used'
      }
    }
    
    // Verify JWT token
    const decoded = jwt.verify(token, MAGIC_LINK_CONFIG.JWT_SECRET, {
      issuer: 'speak60-magic-link',
      audience: 'speak60-users'
    }) as MagicLinkPayload
    
    if (!decoded.email || !decoded.type) {
      return {
        valid: false,
        error: 'Invalid token payload'
      }
    }
    
    // Mark token as used to prevent replay attacks
    usedTokens.add(token)
    
    // Clean up old used tokens periodically (keep last 1000)
    if (usedTokens.size > 1000) {
      const tokenArray = Array.from(usedTokens)
      const tokensToRemove = tokenArray.slice(0, tokenArray.length - 500)
      tokensToRemove.forEach(t => usedTokens.delete(t))
    }
    
    return {
      valid: true,
      payload: decoded
    }
    
  } catch (error) {
    let errorMessage = 'Invalid or expired magic link'
    
    if (error instanceof jwt.JsonWebTokenError) {
      if (error.name === 'TokenExpiredError') {
        errorMessage = 'Magic link has expired. Please request a new one.'
      } else if (error.name === 'JsonWebTokenError') {
        errorMessage = 'Invalid magic link format.'
      }
    }
    
    return {
      valid: false,
      error: errorMessage
    }
  }
}

// Generate full magic link URL
export function generateMagicLink(params: {
  email: string
  type: 'login' | 'signup' | 'password_reset'
  redirectTo?: string
}): string {
  const { email, type, redirectTo } = params
  
  const token = generateMagicLinkToken({ email, type })
  
  const url = new URL(MAGIC_LINK_CONFIG.MAGIC_LINK_PATH, MAGIC_LINK_CONFIG.BASE_URL)
  url.searchParams.set('token', token)
  if (redirectTo) {
    url.searchParams.set('redirect', redirectTo)
  }
  
  return url.toString()
}

// Rate limiting for magic link requests
export function checkRateLimit(email: string): {
  allowed: boolean
  remaining: number
  resetTime: number
  error?: string
} {
  const now = Date.now()
  const key = `magic_link:${email.toLowerCase()}`
  
  let limitData = rateLimitStore.get(key)
  
  // Reset counter if window has passed
  if (!limitData || now > limitData.resetTime) {
    limitData = {
      count: 0,
      resetTime: now + MAGIC_LINK_CONFIG.RATE_LIMIT_WINDOW
    }
  }
  
  // Check if limit exceeded
  if (limitData.count >= MAGIC_LINK_CONFIG.RATE_LIMIT_MAX) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: limitData.resetTime,
      error: `Too many magic link requests. Please wait ${Math.ceil((limitData.resetTime - now) / (60 * 1000))} minutes.`
    }
  }
  
  // Increment counter
  limitData.count++
  rateLimitStore.set(key, limitData)
  
  return {
    allowed: true,
    remaining: MAGIC_LINK_CONFIG.RATE_LIMIT_MAX - limitData.count,
    resetTime: limitData.resetTime
  }
}

// Extract email domain for validation
export function extractEmailDomain(email: string): string {
  const match = email.match(/@([^@]+)$/)
  return match ? match[1].toLowerCase() : ''
}

// Basic email validation
export function validateEmail(email: string): {
  valid: boolean
  error?: string
} {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  
  if (!email || email.trim().length === 0) {
    return { valid: false, error: 'Email address is required' }
  }
  
  if (!emailRegex.test(email)) {
    return { valid: false, error: 'Please enter a valid email address' }
  }
  
  const domain = extractEmailDomain(email)
  
  // Block obviously fake domains
  const blockedDomains = [
    'example.com',
    'test.com',
    'localhost',
    '10minutemail.com',
    'guerrillamail.com'
  ]
  
  if (blockedDomains.includes(domain)) {
    return { valid: false, error: 'Please use a valid email address' }
  }
  
  return { valid: true }
}

// Clean up expired rate limit entries
export function cleanupRateLimit(): number {
  const now = Date.now()
  let cleanedCount = 0
  
  for (const [key, data] of rateLimitStore.entries()) {
    if (now > data.resetTime) {
      rateLimitStore.delete(key)
      cleanedCount++
    }
  }
  
  return cleanedCount
}

// Get magic link statistics (for monitoring)
export function getMagicLinkStats(): {
  usedTokensCount: number
  rateLimitEntriesCount: number
  activeRateLimits: number
} {
  const now = Date.now()
  let activeRateLimits = 0
  
  for (const data of rateLimitStore.values()) {
    if (now <= data.resetTime && data.count > 0) {
      activeRateLimits++
    }
  }
  
  return {
    usedTokensCount: usedTokens.size,
    rateLimitEntriesCount: rateLimitStore.size,
    activeRateLimits
  }
}

// Encode email for URL safety
export function encodeEmailForURL(email: string): string {
  return encodeURIComponent(email.toLowerCase().trim())
}

// Decode email from URL
export function decodeEmailFromURL(encodedEmail: string): string {
  try {
    return decodeURIComponent(encodedEmail).toLowerCase().trim()
  } catch {
    return encodedEmail // Return as-is if decoding fails
  }
}