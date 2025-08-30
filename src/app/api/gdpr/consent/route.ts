import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { securityMiddleware, secureResponse } from '@/middleware/security'
import { logSecurityEvent } from '@/lib/security'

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
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll: () => cookies().getAll().map(({ name, value }) => ({ name, value })),
          setAll: () => {}
        }
      }
    )

    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return secureResponse({ error: 'Unauthorized' }, 401)
    }

    // Apply security middleware
    const securityCheck = await securityMiddleware(request, user.id)
    if (securityCheck) return securityCheck

    // Get user's consent records
    const { data: consents, error } = await supabase
      .from('data_consent')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      throw error
    }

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
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll: () => cookies().getAll().map(({ name, value }) => ({ name, value })),
          setAll: () => {}
        }
      }
    )

    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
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
    const { data: existingConsent, error: checkError } = await supabase
      .from('data_consent')
      .select('*')
      .eq('user_id', user.id)
      .eq('consent_type', consent_type)
      .eq('purpose', purpose)
      .single()

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows returned
      throw checkError
    }

    const now = new Date().toISOString()
    const consentData = {
      user_id: user.id,
      consent_type,
      status,
      purpose,
      legal_basis,
      version: consentVersion,
      given_at: status === 'given' ? now : null,
      withdrawn_at: status === 'withdrawn' ? now : null,
      ip_address: request.headers.get('x-forwarded-for') || request.ip,
      user_agent: request.headers.get('user-agent')
    }

    let result
    if (existingConsent) {
      // Update existing consent
      const { data, error } = await supabase
        .from('data_consent')
        .update({
          ...consentData,
          updated_at: now
        })
        .eq('id', existingConsent.id)
        .select()
        .single()

      if (error) throw error
      result = data
    } else {
      // Create new consent record
      const { data, error } = await supabase
        .from('data_consent')
        .insert(consentData)
        .select()
        .single()

      if (error) throw error
      result = data
    }

    // Log the consent change
    await logSecurityEvent({
      event_type: 'gdpr_consent_updated',
      user_id: user.id,
      ip_address: request.headers.get('x-forwarded-for') || request.ip,
      user_agent: request.headers.get('user-agent'),
      details: {
        consent_type,
        status,
        purpose,
        legal_basis,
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
    
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll: () => cookies().getAll().map(({ name, value }) => ({ name, value })),
          setAll: () => {}
        }
      }
    )
    
    const { data: { user } } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }))
    
    await logSecurityEvent({
      event_type: 'gdpr_consent_error',
      user_id: user?.id,
      ip_address: request.headers.get('x-forwarded-for') || request.ip,
      user_agent: request.headers.get('user-agent'),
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