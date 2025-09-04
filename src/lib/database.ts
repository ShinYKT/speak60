import { prisma } from './prisma'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

export class DatabaseService {
  // User Management
  async createOrUpdateUser(params: {
    email: string
    anonymousId?: string
  }) {
    const { email, anonymousId } = params
    
    try {
      // Magic link などパスワード未設定の作成に対応するため、
      // 新規作成時はダミーの強ランダム値をハッシュ化して保存する
      const placeholderHash = await bcrypt.hash(
        crypto.randomBytes(16).toString('hex'),
        10
      )

      const user = await prisma.user.upsert({
        where: { email: email.toLowerCase() },
        update: {
          anonymousId: anonymousId,
          lastLoginAt: new Date(),
          updatedAt: new Date()
        },
        create: {
          email: email.toLowerCase(),
          passwordHash: placeholderHash,
          anonymousId: anonymousId,
          lastLoginAt: new Date()
        }
      })
      
      return user
    } catch (error) {
      console.error('Error creating/updating user:', error)
      throw error
    }
  }

  async getUserByEmail(email: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() }
      })
      
      return user
    } catch (error) {
      console.error('Error getting user by email:', error)
      throw error
    }
  }

  async getUserById(userId: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId }
      })
      
      return user
    } catch (error) {
      console.error('Error getting user by ID:', error)
      throw error
    }
  }

  // Progress Management
  async getUserProgress(userId: string) {
    try {
      // ユーザーの進捗情報を取得、存在しない場合は作成
      let progress = await prisma.userProgress.findUnique({
        where: { userId: userId }
      })
      
      if (!progress) {
        progress = await prisma.userProgress.create({
          data: {
            userId: userId,
            currentDay: 1,
            completedDays: [],
            streakCount: 0,
            totalPhrasesCompleted: 0
          }
        })
      }
      
      return progress
    } catch (error) {
      console.error('Error getting user progress:', error)
      throw error
    }
  }

  async updateUserProgress(params: {
    userId: string
    currentDay?: number
    completedDays?: number[]
    streakCount?: number
    totalPhrasesCompleted?: number
  }) {
    const { userId, ...updates } = params
    
    try {
      const updateData: any = {}
      if (updates.currentDay !== undefined) updateData.currentDay = updates.currentDay
      if (updates.completedDays !== undefined) updateData.completedDays = updates.completedDays
      if (updates.streakCount !== undefined) updateData.streakCount = updates.streakCount
      if (updates.totalPhrasesCompleted !== undefined) updateData.totalPhrasesCompleted = updates.totalPhrasesCompleted
      updateData.updatedAt = new Date()

      const progress = await prisma.userProgress.upsert({
        where: { userId: userId },
        update: updateData,
        create: {
          userId: userId,
          currentDay: updates.currentDay || 1,
          completedDays: updates.completedDays || [],
          streakCount: updates.streakCount || 0,
          totalPhrasesCompleted: updates.totalPhrasesCompleted || 0
        }
      })
      
      return progress
    } catch (error) {
      console.error('Error updating user progress:', error)
      throw error
    }
  }

  // Audio File Management
  async storeAudioFileMetadata(params: {
    id: string
    userId?: string
    anonymousId?: string
    phraseId: string
    originalName: string
    storedPath: string
    mimeType: string
    fileSize: number
    expiresAt: Date
  }) {
    try {
      const audioFile = await prisma.audioFile.create({
        data: {
          id: params.id,
          userId: params.userId || null,
          anonymousId: params.anonymousId || null,
          phraseId: params.phraseId,
          originalName: params.originalName,
          storedPath: params.storedPath,
          mimeType: params.mimeType,
          fileSize: params.fileSize,
          expiresAt: params.expiresAt
        }
      })
      
      return audioFile
    } catch (error) {
      console.error('Error storing audio file metadata:', error)
      throw error
    }
  }

  async getAudioFile(audioFileId: string) {
    try {
      const audioFile = await prisma.audioFile.findUnique({
        where: { 
          id: audioFileId,
          deletedAt: null
        }
      })
      
      return audioFile
    } catch (error) {
      console.error('Error getting audio file:', error)
      throw error
    }
  }

  async updateAudioFileScoring(audioFileId: string, scoringResult: any) {
    try {
      const audioFile = await prisma.audioFile.update({
        where: { id: audioFileId },
        data: {
          scoringCompleted: true,
          scoringResult: scoringResult
        }
      })
      
      return audioFile
    } catch (error) {
      console.error('Error updating audio file scoring:', error)
      throw error
    }
  }

  async cleanupExpiredAudioFiles() {
    try {
      // 期限切れの音声ファイルを削除
      const expiredFiles = await prisma.audioFile.deleteMany({
        where: {
          expiresAt: {
            lt: new Date()
          }
        }
      })
      
      return expiredFiles.count
    } catch (error) {
      console.error('Error cleaning up expired audio files:', error)
      throw error
    }
  }

  // Subscription Management
  async createOrUpdateSubscription(params: {
    userId: string
    stripeCustomerId: string
    stripeSubscriptionId: string
    stripePriceId?: string
    status: string
    currentPeriodStart?: Date
    currentPeriodEnd?: Date
    anonymousId?: string
  }) {
    try {
      const subscription = await prisma.subscription.upsert({
        where: { stripeSubscriptionId: params.stripeSubscriptionId },
        update: {
          userId: params.userId,
          stripeCustomerId: params.stripeCustomerId,
          stripePriceId: params.stripePriceId,
          status: params.status,
          currentPeriodStart: params.currentPeriodStart,
          currentPeriodEnd: params.currentPeriodEnd,
          anonymousId: params.anonymousId,
          updatedAt: new Date(),
        },
        create: {
          userId: params.userId,
          stripeCustomerId: params.stripeCustomerId,
          stripeSubscriptionId: params.stripeSubscriptionId,
          stripePriceId: params.stripePriceId,
          status: params.status,
          currentPeriodStart: params.currentPeriodStart,
          currentPeriodEnd: params.currentPeriodEnd,
          anonymousId: params.anonymousId,
        },
      })
      
      return subscription
    } catch (error) {
      console.error('Error creating/updating subscription:', error)
      throw error
    }
  }

  async getSubscriptionByUserId(userId: string) {
    try {
      const subscription = await prisma.subscription.findFirst({
        where: { 
          userId: userId, 
          status: { in: ['active', 'trialing'] } 
        },
        orderBy: { updatedAt: 'desc' },
      })
      
      return subscription ? {
        user_id: subscription.userId,
        stripe_customer_id: subscription.stripeCustomerId,
        stripe_subscription_id: subscription.stripeSubscriptionId,
        stripe_price_id: subscription.stripePriceId,
        status: subscription.status,
        current_period_start: subscription.currentPeriodStart,
        current_period_end: subscription.currentPeriodEnd,
        cancel_at_period_end: subscription.cancelAtPeriodEnd,
        canceled_at: subscription.canceledAt,
        anonymous_id: subscription.anonymousId,
        updated_at: subscription.updatedAt,
        id: subscription.id,
      } : null
    } catch (error) {
      console.error('Error getting subscription by user ID:', error)
      throw error
    }
  }

  async getSubscriptionByStripeId(stripeSubscriptionId: string) {
    try {
      const subscription = await prisma.subscription.findUnique({
        where: { stripeSubscriptionId: stripeSubscriptionId }
      })
      
      return subscription ? {
        user_id: subscription.userId,
        stripe_customer_id: subscription.stripeCustomerId,
        stripe_subscription_id: subscription.stripeSubscriptionId,
        stripe_price_id: subscription.stripePriceId,
        status: subscription.status,
        current_period_start: subscription.currentPeriodStart,
        current_period_end: subscription.currentPeriodEnd,
        cancel_at_period_end: subscription.cancelAtPeriodEnd,
        canceled_at: subscription.canceledAt,
        anonymous_id: subscription.anonymousId,
        updated_at: subscription.updatedAt,
        id: subscription.id,
      } : null
    } catch (error) {
      console.error('Error getting subscription by Stripe ID:', error)
      throw error
    }
  }

  // Anonymous User Rate Limiting
  async checkAnonymousRateLimit(params: {
    anonymousId: string
    fingerprint?: string
    ipAddress?: string
  }) {
    try {
      // 匿名ユーザーのレート制限をチェック
      // 簡略化のために、同じanonymousIdからのリクエストを1日1回に制限
      const today = new Date().toISOString().split('T')[0]
      
      const existingAttempt = await prisma.anonymousAttempt.findUnique({
        where: {
          anonymousId_attemptDate: {
            anonymousId: params.anonymousId,
            attemptDate: today
          }
        }
      })
      
      // 既に今日の試行がある場合は制限する
      if (existingAttempt) {
        return false
      }
      
      // 新しい試行を記録
      await prisma.anonymousAttempt.create({
        data: {
          anonymousId: params.anonymousId,
          attemptDate: today,
          fingerprint: params.fingerprint,
          ipAddress: params.ipAddress
        }
      })
      
      return true
    } catch (error) {
      console.error('Error checking anonymous rate limit:', error)
      // エラー時は制限しない
      return true
    }
  }

  async getAnonymousAttempts(anonymousId: string, date?: string) {
    try {
      const targetDate = date || new Date().toISOString().split('T')[0]
      
      const attempt = await prisma.anonymousAttempt.findUnique({
        where: {
          anonymousId_attemptDate: {
            anonymousId: anonymousId,
            attemptDate: targetDate
          }
        }
      })
      
      return attempt
    } catch (error) {
      console.error('Error getting anonymous attempts:', error)
      throw error
    }
  }

  // Scoring Attempts History
  async storeScoringAttempt(params: {
    userId?: string
    anonymousId?: string
    phraseId: string
    audioFileId?: string
    scoreTotal?: number
    scoreWords?: number
    scorePronunciation?: number
    scoreIntonation?: number
    scorePace?: number
    transcript?: string
    confidence?: number
    recordingDuration?: number
    processingTime?: number
    sttService?: string
  }) {
    try {
      const scoringAttempt = await prisma.scoringAttempt.create({
        data: {
          userId: params.userId || null,
          anonymousId: params.anonymousId || null,
          phraseId: params.phraseId,
          audioFileId: params.audioFileId || null,
          scoreTotal: params.scoreTotal,
          scoreWords: params.scoreWords,
          scorePronunciation: params.scorePronunciation,
          scoreIntonation: params.scoreIntonation,
          scorePace: params.scorePace,
          transcript: params.transcript,
          confidence: params.confidence,
          recordingDuration: params.recordingDuration,
          processingTime: params.processingTime,
          sttService: params.sttService || 'mock'
        }
      })
      
      return scoringAttempt
    } catch (error) {
      console.error('Error storing scoring attempt:', error)
      throw error
    }
  }

  async getUserScoringHistory(userId: string, limit: number = 10) {
    try {
      const scoringAttempts = await prisma.scoringAttempt.findMany({
        where: { userId: userId },
        orderBy: { createdAt: 'desc' },
        take: limit
      })
      
      return scoringAttempts
    } catch (error) {
      console.error('Error getting user scoring history:', error)
      throw error
    }
  }

  async getAnonymousScoringHistory(anonymousId: string, limit: number = 10) {
    try {
      const scoringAttempts = await prisma.scoringAttempt.findMany({
        where: { anonymousId: anonymousId },
        orderBy: { createdAt: 'desc' },
        take: limit
      })
      
      return scoringAttempts
    } catch (error) {
      console.error('Error getting anonymous scoring history:', error)
      throw error
    }
  }

  // Phrases Management
  async getPhraseByDay(dayIndex: number) {
    try {
      const phrase = await prisma.phrase.findUnique({
        where: { dayIndex: dayIndex }
      })
      
      return phrase
    } catch (error) {
      console.error('Error getting phrase by day:', error)
      throw error
    }
  }

  async getPhraseById(phraseId: string) {
    try {
      const phrase = await prisma.phrase.findUnique({
        where: { id: phraseId }
      })
      
      return phrase
    } catch (error) {
      console.error('Error getting phrase by ID:', error)
      throw error
    }
  }

  async getPhrasesByCategory(category: string) {
    try {
      const phrases = await prisma.phrase.findMany({
        where: { 
          category: category,
          isActive: true
        },
        orderBy: { dayIndex: 'asc' }
      })
      
      return phrases
    } catch (error) {
      console.error('Error getting phrases by category:', error)
      throw error
    }
  }

  async searchPhrases(query: string) {
    try {
      const phrases = await prisma.phrase.findMany({
        where: {
          OR: [
            { text: { contains: query, mode: 'insensitive' } },
            { japanese: { contains: query } }
          ],
          isActive: true
        },
        orderBy: { dayIndex: 'asc' }
      })
      
      return phrases
    } catch (error) {
      console.error('Error searching phrases:', error)
      throw error
    }
  }

  async updatePhraseStatistics(params: {
    phraseId: string
    score: number
    completionTime: number
    wasSkipped?: boolean
  }) {
    try {
      // フレーズの統計情報を更新
      await prisma.phrase.update({
        where: { id: params.phraseId },
        data: {
          totalAttempts: {
            increment: 1
          },
          totalScore: {
            increment: params.score
          },
          totalTimeSpent: {
            increment: params.completionTime
          },
          timesSkipped: {
            increment: params.wasSkipped ? 1 : 0
          },
          updatedAt: new Date()
        }
      })
    } catch (error) {
      console.error('Error updating phrase statistics:', error)
      throw error
    }
  }

  async getAllPhrases(limit?: number, offset?: number) {
    try {
      let query = prisma.phrase.findMany({
        where: { isActive: true },
        orderBy: { dayIndex: 'asc' }
      })
      
      if (limit) {
        query = query.take(limit)
      }
      
      if (offset) {
        query = query.skip(offset)
      }
      
      const phrases = await query
      
      return phrases
    } catch (error) {
      console.error('Error getting all phrases:', error)
      throw error
    }
  }

  async getPhraseCategories() {
    try {
      const categories = await prisma.phraseCategory.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' }
      })
      
      return categories
    } catch (error) {
      console.error('Error getting phrase categories:', error)
      throw error
    }
  }

  // STT Usage Tracking
  async recordSTTUsage(params: {
    userId?: string
    anonymousId?: string
    provider: string
    audioFileId?: string
    audioDurationSeconds: number
    fileSizeBytes: number
    audioFormat: string
    transcriptLength?: number
    confidenceScore?: number
    wordCount?: number
    processingTimeMs?: number
    success: boolean
    errorCode?: string
    errorMessage?: string
  }) {
    try {
      const sttUsage = await prisma.sttUsage.create({
        data: {
          userId: params.userId || null,
          anonymousId: params.anonymousId || null,
          provider: params.provider,
          audioFileId: params.audioFileId || null,
          audioDurationSeconds: params.audioDurationSeconds,
          fileSizeBytes: params.fileSizeBytes,
          audioFormat: params.audioFormat,
          transcriptLength: params.transcriptLength || null,
          confidenceScore: params.confidenceScore || null,
          wordCount: params.wordCount || null,
          processingTimeMs: params.processingTimeMs || null,
          success: params.success,
          errorCode: params.errorCode || null,
          errorMessage: params.errorMessage || null
        }
      })
      
      return sttUsage
    } catch (error) {
      console.error('Error recording STT usage:', error)
      throw error
    }
  }

  async getSTTUsageStats(params: {
    userId?: string
    anonymousId?: string
    daysBack?: number
  }) {
    try {
      // STT使用統計を取得
      // 簡略化のために、指定された日数分の統計を集計
      const daysBack = params.daysBack || 30
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - daysBack)
      
      const usages = await prisma.sttUsage.findMany({
        where: {
          OR: [
            { userId: params.userId || undefined },
            { anonymousId: params.anonymousId || undefined }
          ],
          createdAt: {
            gte: startDate
          }
        }
      })
      
      // 統計を計算
      const totalUsages = usages.length
      const successfulUsages = usages.filter(u => u.success).length
      const totalDuration = usages.reduce((sum, u) => sum + (u.audioDurationSeconds || 0), 0)
      const totalWords = usages.reduce((sum, u) => sum + (u.wordCount || 0), 0)
      
      return {
        totalUsages,
        successfulUsages,
        successRate: totalUsages > 0 ? (successfulUsages / totalUsages) * 100 : 0,
        totalDuration,
        totalWords,
        averageWordsPerMinute: totalDuration > 0 ? (totalWords / totalDuration) * 60 : 0
      }
    } catch (error) {
      console.error('Error getting STT usage stats:', error)
      throw error
    }
  }

  async getDailySTTSummary(date?: string) {
    try {
      const targetDate = date ? new Date(date) : new Date()
      const startOfDay = new Date(targetDate)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(targetDate)
      endOfDay.setHours(23, 59, 59, 999)
      
      const usages = await prisma.sttUsage.findMany({
        where: {
          createdAt: {
            gte: startOfDay,
            lte: endOfDay
          }
        }
      })
      
      return usages
    } catch (error) {
      console.error('Error getting daily STT summary:', error)
      throw error
    }
  }

  // Refund Management
  async checkRefundEligibility(subscriptionId: string) {
    try {
      const subscription = await prisma.subscription.findUnique({
        where: { id: subscriptionId }
      })
      
      if (!subscription) {
        return false
      }
      
      // サブスクリプションが作成されてから7日以内であれば返金可能
      const now = new Date()
      const subscriptionAge = now.getTime() - subscription.createdAt.getTime()
      const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000
      
      return subscriptionAge <= sevenDaysInMs
    } catch (error) {
      console.error('Error checking refund eligibility:', error)
      throw error
    }
  }

  async createRefundRequest(params: {
    userId: string
    subscriptionId: string
    reason: string
    reasonDetails?: string
  }) {
    try {
      const refundRequest = await prisma.refundRequest.create({
        data: {
          userId: params.userId,
          subscriptionId: params.subscriptionId,
          reason: params.reason,
          reasonDetails: params.reasonDetails || null
        }
      })
      
      return refundRequest
    } catch (error) {
      console.error('Error creating refund request:', error)
      throw error
    }
  }

  async getUserRefundRequests(userId: string, limit: number = 10) {
    try {
      const refundRequests = await prisma.refundRequest.findMany({
        where: { userId: userId },
        orderBy: { createdAt: 'desc' },
        take: limit
      })
      
      return refundRequests
    } catch (error) {
      console.error('Error getting user refund requests:', error)
      throw error
    }
  }

  async getRefundRequest(requestId: string) {
    try {
      const refundRequest = await prisma.refundRequest.findUnique({
        where: { id: requestId },
        include: {
          subscription: true
        }
      })
      
      return refundRequest
    } catch (error) {
      console.error('Error getting refund request:', error)
      throw error
    }
  }

  async updateRefundRequestStatus(requestId: string, status: string, failureReason?: string) {
    try {
      const updateData: any = { 
        status: status,
        updatedAt: new Date()
      }
      
      if (status === 'failed' && failureReason) {
        updateData.failureReason = failureReason
      }

      const refundRequest = await prisma.refundRequest.update({
        where: { id: requestId },
        data: updateData
      })
      
      return refundRequest
    } catch (error) {
      console.error('Error updating refund request status:', error)
      throw error
    }
  }

  async processRefundRequest(requestId: string, stripeRefundId: string, processedBy: string = 'system') {
    try {
      await prisma.refundRequest.update({
        where: { id: requestId },
        data: {
          status: 'processed',
          stripeRefundId: stripeRefundId,
          processedBy: processedBy,
          processedAt: new Date(),
          updatedAt: new Date()
        }
      })
      
      return true
    } catch (error) {
      console.error('Error processing refund request:', error)
      throw error
    }
  }

  async getRefundReasons() {
    try {
      const refundReasons = await prisma.refundReason.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' }
      })
      
      return refundReasons
    } catch (error) {
      console.error('Error getting refund reasons:', error)
      // デフォルトの返金理由を返す
      return [
        { reasonCode: 'not_satisfied', displayText: 'サービスに満足できませんでした', sortOrder: 1 },
        { reasonCode: 'technical_issues', displayText: '技術的な問題がありました', sortOrder: 2 },
        { reasonCode: 'accidental_purchase', displayText: '間違って購入してしまいました', sortOrder: 3 },
        { reasonCode: 'changed_mind', displayText: '考えが変わりました', sortOrder: 4 },
        { reasonCode: 'financial_reasons', displayText: '経済的な理由', sortOrder: 5 },
        { reasonCode: 'found_alternative', displayText: '他のサービスを見つけました', sortOrder: 6 },
        { reasonCode: 'other', displayText: 'その他', sortOrder: 99 }
      ]
    }
  }

  // Subscription Management
  async getSubscriptionDetails(userId: string) {
    try {
      const subscription = await prisma.subscription.findFirst({
        where: { 
          userId: userId,
          status: { in: ['active', 'trialing'] } 
        },
        orderBy: { createdAt: 'desc' }
      })
      
      return subscription
    } catch (error) {
      console.error('Error getting subscription details:', error)
      throw error
    }
  }

  async cancelSubscription(params: {
    userId: string
    subscriptionId: string
    cancelImmediately?: boolean
    cancellationReason?: string
  }) {
    try {
      const updateData: any = {
        cancelAtPeriodEnd: !params.cancelImmediately,
        canceledAt: new Date(),
        cancellationReason: params.cancellationReason || 'user_requested',
        updatedAt: new Date()
      }
      
      // 即時キャンセルの場合はステータスを直接変更
      if (params.cancelImmediately) {
        updateData.status = 'canceled'
      }

      const subscription = await prisma.subscription.update({
        where: { id: params.subscriptionId },
        data: updateData
      })
      
      return subscription
    } catch (error) {
      console.error('Error canceling subscription:', error)
      throw error
    }
  }

  async reactivateSubscription(userId: string, subscriptionId: string) {
    try {
      const subscription = await prisma.subscription.update({
        where: { id: subscriptionId },
        data: {
          cancelAtPeriodEnd: false,
          canceledAt: null,
          cancellationReason: null,
          updatedAt: new Date()
        }
      })
      
      return subscription
    } catch (error) {
      console.error('Error reactivating subscription:', error)
      throw error
    }
  }

  // Billing History Management
  async getUserBillingHistory(userId: string, limit: number = 12) {
    try {
      const billingHistory = await prisma.billingHistory.findMany({
        where: { userId: userId },
        orderBy: { billingDate: 'desc' },
        take: limit
      })
      
      return billingHistory
    } catch (error) {
      console.error('Error getting user billing history:', error)
      throw error
    }
  }

  async createBillingRecord(params: {
    userId: string
    subscriptionId: string
    stripeInvoiceId: string
    amountCents: number
    status: string
    billingDate: string
    periodStart?: string
    periodEnd?: string
    description?: string
    paymentMethodType?: string
    paymentMethodBrand?: string
    paymentMethodLast4?: string
    invoicePdfUrl?: string
    invoiceNumber?: string
  }) {
    try {
      const billingRecord = await prisma.billingHistory.create({
        data: {
          userId: params.userId,
          subscriptionId: params.subscriptionId,
          stripeInvoiceId: params.stripeInvoiceId,
          amountCents: params.amountCents,
          status: params.status,
          billingDate: new Date(params.billingDate),
          periodStart: params.periodStart ? new Date(params.periodStart) : null,
          periodEnd: params.periodEnd ? new Date(params.periodEnd) : null,
          description: params.description || null,
          paymentMethodType: params.paymentMethodType || null,
          paymentMethodBrand: params.paymentMethodBrand || null,
          paymentMethodLast4: params.paymentMethodLast4 || null,
          invoicePdfUrl: params.invoicePdfUrl || null,
          invoiceNumber: params.invoiceNumber || null
        }
      })
      
      return billingRecord
    } catch (error) {
      console.error('Error creating billing record:', error)
      throw error
    }
  }

  async updateBillingRecordStatus(stripeInvoiceId: string, status: string) {
    try {
      const billingRecord = await prisma.billingHistory.update({
        where: { stripeInvoiceId: stripeInvoiceId },
        data: { 
          status: status,
          updatedAt: new Date()
        }
      })
      
      return billingRecord
    } catch (error) {
      console.error('Error updating billing record status:', error)
      throw error
    }
  }

  // Health check
  async healthCheck() {
    try {
      // データベース接続を確認するために、ユーザーテーブルのカウントを取得
      const userCount = await prisma.user.count()
      
      return { status: 'ok', timestamp: new Date().toISOString(), userCount }
    } catch (error) {
      console.error('Database health check failed:', error)
      throw error
    }
  }
}

export const db = new DatabaseService()

// Legacy function exports for backward compatibility during migration
export async function checkAnonymousFreeAttempt(params: {
  anonymousId: string
  fingerprint?: string
  ipAddress?: string
}): Promise<boolean> {
  return db.checkAnonymousRateLimit(params)
}

export async function createOrGetUser(email: string): Promise<string | null> {
  try {
    const user = await db.createOrUpdateUser({ email })
    return user.id
  } catch (error) {
    console.error('Error in createOrGetUser:', error)
    return null
  }
}
