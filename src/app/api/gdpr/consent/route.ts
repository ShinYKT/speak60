import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { securityMiddleware, secureResponse } from '@/middleware/security'
import { logSecurityEvent } from '@/lib/security'
import { prisma } from '@/lib/prisma'

export interface ConsentRecord {
  consent_type: string
  status: 'given' | 'withdrawn' | 'pending'
  purpose: string
  legal_basis: string
  given_at?: Date
  withdrawn_at?: Date
  version: string
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const user = session?.user
    
    if (!user || !user.email) {
      return secureResponse({ error: 'Unauthorized' }, 401)
    }

    // Apply security middleware
    const securityCheck = await securityMiddleware(request, user.id)
    if (securityCheck) return securityCheck

    // Get user's consent records from Prisma
    const consents = await prisma.dataConsent.findMany({
      where: {
        userId: user.id
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return secureResponse({
      consents: consents || [],
      gdpr_rights: {
        right_to_access: 'You can request a copy of your personal data',
        right_to_rectification: 'You can request correction of inaccurate data',
        right_to_erasure: 'You can request deletion of your personal data',
        right_to_portability: 'You can request export of your data',
        right_to_restrict: 'You can request limitation of data processing',
        right_to_object: 'You can object to certain types of processing'
      }
    })

  } catch (error) {
    console.error('GDPR consent GET API error:', error)
    return secureResponse(
      { error: 'Failed to retrieve consent information' },
      500
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const user = session?.user
    
    if (!user || !user.email) {
      return secureResponse({ error: 'Unauthorized' }, 401)
    }

    // Apply security middleware
    const securityCheck = await securityMiddleware(request, user.id)
    if (securityCheck) return securityCheck

    const body = await request.json()
    const { consent_type, status, purpose, legal_basis } = body

    if (!consent_type || !status || !purpose || !legal_basis) {
      return secureResponse({ 
        error: 'Missing required fields: consent_type, status, purpose, legal_basis' 
      }, 400)
    }

    const validStatuses = ['given', 'withdrawn', 'pending']
    if (!validStatuses.includes(status)) {
      return secureResponse({ 
        error: 'Invalid status. Must be one of: given, withdrawn, pending' 
      }, 400)
    }

    // Current consent management version
    const consentVersion = process.env.GDPR_CONSENT_VERSION || '1.0'

    // Check if consent record already exists
    const existingConsent = await prisma.dataConsent.findUnique({
      where: {
        userId_consentType_purpose: {
          userId: user.id,
          consentType: consent_type,
          purpose: purpose
        }
      }
    })

    const now = new Date()
    const consentData = {
      userId: user.id,
      consentType: consent_type,
      status,
      purpose,
      legalBasis: legal_basis,
      version: consentVersion,
      givenAt: status === 'given' ? now : null,
      withdrawnAt: status === 'withdrawn' ? now : null,
      ipAddress: request.headers.get('x-forwarded-for') || request.ip,
      userAgent: request.headers.get('user-agent')
    }

    let result
    if (existingConsent) {
      // Update existing consent
      result = await prisma.dataConsent.update({
        where: {
          id: existingConsent.id
        },
        data: {
          ...consentData,
          updatedAt: now
        }
      })
    } else {
      // Create new consent record
      result = await prisma.dataConsent.create({
        data: consentData
      })
    }

    // Log the consent change
    await logSecurityEvent({
      eventType: 'gdpr_consent_updated',
      userId: user.id,
      ipAddress: request.headers.get('x-forwarded-for') || request.ip,
      userAgent: request.headers.get('user-agent'),
      details: {
        consentType: consent_type,
        status,
        purpose,
        legalBasis: legal_basis,
        version: consentVersion,
        action: existingConsent ? 'updated' : 'created'
      }
    })

    return secureResponse({
      success: true,
      consent: result,
      message: `Consent ${status} successfully recorded`
    })

  } catch (error) {
    console.error('GDPR consent POST API error:', error)
    
    const session = await getServerSession(authOptions)
    const user = session?.user
    
    await logSecurityEvent({
      eventType: 'gdpr_consent_error',
      userId: user?.id,
      ipAddress: request.headers.get('x-forwarded-for') || request.ip,
      userAgent: request.headers.get('user-agent'),
      details: { 
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    })

    return secureResponse(
      { error: 'Failed to update consent information' },
      500
    )
  }
}