import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { securityMiddleware, secureResponse } from '@/middleware/security'
import { logSecurityEvent } from '@/lib/security'
import { prisma } from '@/lib/prisma'
import Stripe from 'stripe'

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
    const { confirmation_code, reason } = body

    // In production, require email confirmation code
    if (!confirmation_code || confirmation_code !== 'CONFIRM_DELETE') {
      return secureResponse({ 
        error: 'Confirmation code required. Please confirm you want to permanently delete all your data.' 
      }, 400)
    }

    // Log the deletion request first
    await logSecurityEvent({
      eventType: 'gdpr_data_deletion_request',
      userId: user.id,
      ipAddress: request.headers.get('x-forwarded-for') || request.ip,
      userAgent: request.headers.get('user-agent'),
      details: { reason }
    })

    try {
      // Delete user data in order (respecting foreign key constraints)
      
      // 1. Delete attempts and audio files
      await prisma.attempt.deleteMany({
        where: { userId: user.id }
      })
      
      await prisma.audioFile.deleteMany({
        where: { userId: user.id }
      })
      
      // 2. Delete billing history
      await prisma.billingHistory.deleteMany({
        where: { userId: user.id }
      })
      
      // 3. Delete security audit logs (optional - might want to keep for legal reasons)
      await prisma.securityAudit.deleteMany({
        where: { userId: user.id }
      })
      
      // 4. Delete rate limits
      await prisma.rateLimit.deleteMany({
        where: { userId: user.id }
      })
      
      // 5. Delete GDPR consent records
      await prisma.dataConsent.deleteMany({
        where: { userId: user.id }
      })
      
      // 6. Delete subscriptions (this should also cancel in Stripe)
      const subscriptions = await prisma.subscription.findMany({
        where: { userId: user.id },
        select: { stripeSubscriptionId: true }
      })

      if (subscriptions.length > 0) {
        // Cancel Stripe subscriptions
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
          apiVersion: '2024-06-20'
        })
        
        for (const sub of subscriptions) {
          if (sub.stripeSubscriptionId) {
            try {
              await stripe.subscriptions.cancel(sub.stripeSubscriptionId)
            } catch (stripeError) {
              console.error('Failed to cancel Stripe subscription:', stripeError)
            }
          }
        }
      }
      
      await prisma.subscription.deleteMany({
        where: { userId: user.id }
      })
      
      // 7. Finally delete the user record
      await prisma.user.delete({
        where: { id: user.id }
      })

      // Log successful deletion
      await logSecurityEvent({
        eventType: 'gdpr_data_deletion_completed',
        userId: null, // User no longer exists
        ipAddress: request.headers.get('x-forwarded-for') || request.ip,
        userAgent: request.headers.get('user-agent'),
        details: { 
          deletedUserId: user.id,
          reason,
          tablesAffected: [
            'users', 'attempts', 'audio_files', 'billing_history',
            'security_audit', 'rate_limits', 'data_consent', 'subscriptions'
          ]
        }
      })

      return secureResponse({
        success: true,
        message: 'All user data has been permanently deleted',
        deletionDate: new Date().toISOString()
      })

    } catch (deletionError) {
      // Log failed deletion
      await logSecurityEvent({
        eventType: 'gdpr_data_deletion_failed',
        userId: user.id,
        ipAddress: request.headers.get('x-forwarded-for') || request.ip,
        userAgent: request.headers.get('user-agent'),
        details: { 
          reason,
          error: deletionError instanceof Error ? deletionError.message : 'Unknown error'
        }
      })

      throw deletionError
    }

  } catch (error) {
    console.error('GDPR deletion API error:', error)
    
    return secureResponse(
      { error: 'Failed to delete user data. Please contact support.' },
      500
    )
  }
}