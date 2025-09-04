import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { securityMiddleware, secureResponse } from '@/middleware/security'
import { exportUserData, logSecurityEvent } from '@/lib/security'
import { prisma } from '@/lib/prisma'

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

    // Export user data
    const userData = await exportUserData(user.id)

    // Log the data export request
    await logSecurityEvent({
      eventType: 'gdpr_data_export',
      userId: user.id,
      ipAddress: request.headers.get('x-forwarded-for') || request.ip,
      userAgent: request.headers.get('user-agent'),
      details: { 
        dataTypes: Object.keys(userData),
        totalRecords: Object.values(userData).reduce((sum, arr) => 
          sum + (Array.isArray(arr) ? arr.length : 1), 0
        )
      }
    })

    return secureResponse({
      userData: userData,
      exportDate: new Date().toISOString(),
      format: 'json'
    })

  } catch (error) {
    console.error('GDPR export API error:', error)
    
    const session = await getServerSession(authOptions)
    const user = session?.user
    
    await logSecurityEvent({
      eventType: 'gdpr_export_error',
      userId: user?.id,
      ipAddress: request.headers.get('x-forwarded-for') || request.ip,
      userAgent: request.headers.get('user-agent'),
      details: { 
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    })

    return secureResponse(
      { error: 'Failed to export user data' },
      500
    )
  }
}