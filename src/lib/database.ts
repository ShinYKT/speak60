import { supabaseAdmin } from './supabase-admin'

export class DatabaseService {
  private supabase = supabaseAdmin

  // User Management
  async createOrUpdateUser(params: {
    email: string
    anonymousId?: string
  }) {
    if (!this.supabase) {
      throw new Error('Supabase client not initialized')
    }
    const { email, anonymousId } = params
    
    const { data, error } = await this.supabase
      .from('users')
      .upsert({
        email: email.toLowerCase(),
        anonymous_id: anonymousId,
        last_login_at: new Date().toISOString()
      }, {
        onConflict: 'email',
        ignoreDuplicates: false
      })
      .select()
      .single()
    
    if (error) throw error
    return data
  }

  async getUserByEmail(email: string) {
    if (!this.supabase) {
      throw new Error('Supabase client not initialized')
    }
    const { data, error } = await this.supabase
      .from('users')
      .select('*')
      .eq('email', email.toLowerCase())
      .single()
    
    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  async getUserById(userId: string) {
    if (!this.supabase) {
      throw new Error('Supabase client not initialized')
    }
    const { data, error } = await this.supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()
    
    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  // Progress Management
  async getUserProgress(userId: string) {
    if (!this.supabase) {
      throw new Error('Supabase client not initialized')
    }
    const { data, error } = await this.supabase
      .rpc('get_or_create_user_progress', {
        p_user_id: userId
      })
    
    if (error) throw error
    return data?.[0] || null
  }

  async updateUserProgress(params: {
    userId: string
    currentDay?: number
    completedDays?: number[]
    streakCount?: number
    totalPhrasesCompleted?: number
  }) {
    const { userId, ...updates } = params
    
    const updateData: any = {}
    if (updates.currentDay !== undefined) updateData.current_day = updates.currentDay
    if (updates.completedDays !== undefined) updateData.completed_days = updates.completedDays
    if (updates.streakCount !== undefined) updateData.streak_count = updates.streakCount
    if (updates.totalPhrasesCompleted !== undefined) updateData.total_phrases_completed = updates.totalPhrasesCompleted

    const { data, error } = await this.supabase
      .from('user_progress')
      .upsert({
        user_id: userId,
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .select()
      .single()
    
    if (error) throw error
    return data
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
    const { data, error } = await this.supabase
      .from('audio_files')
      .insert({
        id: params.id,
        user_id: params.userId || null,
        anonymous_id: params.anonymousId || null,
        phrase_id: params.phraseId,
        original_name: params.originalName,
        stored_path: params.storedPath,
        mime_type: params.mimeType,
        file_size: params.fileSize,
        expires_at: params.expiresAt.toISOString()
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  async getAudioFile(audioFileId: string) {
    const { data, error } = await this.supabase
      .from('audio_files')
      .select('*')
      .eq('id', audioFileId)
      .is('deleted_at', null)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  async updateAudioFileScoring(audioFileId: string, scoringResult: any) {
    const { data, error } = await this.supabase
      .from('audio_files')
      .update({
        scoring_completed: true,
        scoring_result: scoringResult
      })
      .eq('id', audioFileId)
      .select()
      .single()

    if (error) throw error
    return data
  }

  async cleanupExpiredAudioFiles() {
    const { data, error } = await this.supabase
      .rpc('cleanup_expired_audio_files')

    if (error) throw error
    return data as number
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
    const { data, error } = await this.supabase
      .from('subscriptions')
      .upsert({
        user_id: params.userId,
        stripe_customer_id: params.stripeCustomerId,
        stripe_subscription_id: params.stripeSubscriptionId,
        stripe_price_id: params.stripePriceId,
        status: params.status,
        current_period_start: params.currentPeriodStart?.toISOString(),
        current_period_end: params.currentPeriodEnd?.toISOString(),
        anonymous_id: params.anonymousId,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'stripe_subscription_id',
        ignoreDuplicates: false
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  async getSubscriptionByUserId(userId: string) {
    const { data, error } = await this.supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .in('status', ['active', 'trialing'])
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  async getSubscriptionByStripeId(stripeSubscriptionId: string) {
    const { data, error } = await this.supabase
      .from('subscriptions')
      .select('*')
      .eq('stripe_subscription_id', stripeSubscriptionId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  // Anonymous User Rate Limiting
  async checkAnonymousRateLimit(params: {
    anonymousId: string
    fingerprint?: string
    ipAddress?: string
  }) {
    const { data, error } = await this.supabase
      .rpc('check_anonymous_rate_limit', {
        p_anonymous_id: params.anonymousId,
        p_fingerprint: params.fingerprint || null,
        p_ip_address: params.ipAddress || null
      })

    if (error) throw error
    return data as boolean
  }

  async getAnonymousAttempts(anonymousId: string, date?: string) {
    const targetDate = date || new Date().toISOString().split('T')[0]
    
    const { data, error } = await this.supabase
      .from('anonymous_attempts')
      .select('*')
      .eq('anonymous_id', anonymousId)
      .eq('attempt_date', targetDate)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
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
    const { data, error } = await this.supabase
      .from('scoring_attempts')
      .insert({
        user_id: params.userId || null,
        anonymous_id: params.anonymousId || null,
        phrase_id: params.phraseId,
        audio_file_id: params.audioFileId || null,
        score_total: params.scoreTotal,
        score_words: params.scoreWords,
        score_pronunciation: params.scorePronunciation,
        score_intonation: params.scoreIntonation,
        score_pace: params.scorePace,
        transcript: params.transcript,
        confidence: params.confidence,
        recording_duration: params.recordingDuration,
        processing_time: params.processingTime,
        stt_service: params.sttService || 'mock'
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  async getUserScoringHistory(userId: string, limit: number = 10) {
    const { data, error } = await this.supabase
      .from('scoring_attempts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error
    return data || []
  }

  async getAnonymousScoringHistory(anonymousId: string, limit: number = 10) {
    const { data, error } = await this.supabase
      .from('scoring_attempts')
      .select('*')
      .eq('anonymous_id', anonymousId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error
    return data || []
  }

  // Phrases Management
  async getPhraseByDay(dayIndex: number) {
    if (!this.supabase) {
      throw new Error('Supabase client not initialized')
    }
    const { data, error } = await this.supabase
      .rpc('get_phrase_by_day', {
        p_day_index: dayIndex
      })

    if (error) throw error
    return data?.[0] || null
  }

  async getPhraseById(phraseId: string) {
    const { data, error } = await this.supabase
      .from('phrases')
      .select('*')
      .eq('id', phraseId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  async getPhrasesByCategory(category: string) {
    if (!this.supabase) {
      throw new Error('Supabase client not initialized')
    }
    const { data, error } = await this.supabase
      .rpc('get_phrases_by_category', {
        p_category: category
      })

    if (error) throw error
    return data || []
  }

  async searchPhrases(query: string) {
    if (!this.supabase) {
      throw new Error('Supabase client not initialized')
    }
    const { data, error } = await this.supabase
      .rpc('search_phrases', {
        p_query: query
      })

    if (error) throw error
    return data || []
  }

  async updatePhraseStatistics(params: {
    phraseId: string
    score: number
    completionTime: number
    wasSkipped?: boolean
  }) {
    const { error } = await this.supabase
      .rpc('update_phrase_statistics', {
        p_phrase_id: params.phraseId,
        p_score: params.score,
        p_completion_time: params.completionTime,
        p_was_skipped: params.wasSkipped || false
      })

    if (error) throw error
  }

  async getAllPhrases(limit?: number, offset?: number) {
    if (!this.supabase) {
      throw new Error('Supabase client not initialized')
    }
    let query = this.supabase
      .from('phrases')
      .select('*')
      .eq('is_active', true)
      .order('day_index')

    if (limit) query = query.limit(limit)
    if (offset) query = query.range(offset, offset + (limit || 50) - 1)

    const { data, error } = await query
    
    if (error) throw error
    return data || []
  }

  async getPhraseCategories() {
    if (!this.supabase) {
      throw new Error('Supabase client not initialized')
    }
    const { data, error } = await this.supabase
      .from('phrase_categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')

    if (error) throw error
    return data || []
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
    const { data, error } = await this.supabase
      .from('stt_usage')
      .insert({
        user_id: params.userId || null,
        anonymous_id: params.anonymousId || null,
        provider: params.provider,
        audio_file_id: params.audioFileId || null,
        audio_duration_seconds: params.audioDurationSeconds,
        file_size_bytes: params.fileSizeBytes,
        audio_format: params.audioFormat,
        transcript_length: params.transcriptLength || null,
        confidence_score: params.confidenceScore || null,
        word_count: params.wordCount || null,
        processing_time_ms: params.processingTimeMs || null,
        success: params.success,
        error_code: params.errorCode || null,
        error_message: params.errorMessage || null
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  async getSTTUsageStats(params: {
    userId?: string
    anonymousId?: string
    daysBack?: number
  }) {
    const { data, error } = await this.supabase
      .rpc('get_stt_usage_stats', {
        p_user_id: params.userId || null,
        p_anonymous_id: params.anonymousId || null,
        p_days_back: params.daysBack || 30
      })

    if (error) throw error
    return data?.[0] || null
  }

  async getDailySTTSummary(date?: string) {
    const { data, error } = await this.supabase
      .rpc('get_daily_stt_summary', {
        p_date: date || new Date().toISOString().split('T')[0]
      })

    if (error) throw error
    return data || []
  }

  // Refund Management
  async checkRefundEligibility(subscriptionId: string) {
    const { data, error } = await this.supabase
      .rpc('is_refund_eligible', {
        p_subscription_id: subscriptionId
      })

    if (error) throw error
    return data as boolean
  }

  async createRefundRequest(params: {
    userId: string
    subscriptionId: string
    reason: string
    reasonDetails?: string
  }) {
    const { data, error } = await this.supabase
      .rpc('create_refund_request', {
        p_user_id: params.userId,
        p_subscription_id: params.subscriptionId,
        p_reason: params.reason,
        p_reason_details: params.reasonDetails || null
      })

    if (error) throw error
    return data?.[0] || null
  }

  async getUserRefundRequests(userId: string, limit: number = 10) {
    const { data, error } = await this.supabase
      .rpc('get_user_refund_requests', {
        p_user_id: userId,
        p_limit: limit
      })

    if (error) throw error
    return data || []
  }

  async getRefundRequest(requestId: string) {
    const { data, error } = await this.supabase
      .from('refund_requests')
      .select(`
        *,
        subscription:subscriptions(*)
      `)
      .eq('id', requestId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  async updateRefundRequestStatus(requestId: string, status: string, failureReason?: string) {
    const updateData: any = { 
      status,
      updated_at: new Date().toISOString()
    }
    
    if (status === 'failed' && failureReason) {
      updateData.failure_reason = failureReason
    }

    const { data, error } = await this.supabase
      .from('refund_requests')
      .update(updateData)
      .eq('id', requestId)
      .select()
      .single()

    if (error) throw error
    return data
  }

  async processRefundRequest(requestId: string, stripeRefundId: string, processedBy: string = 'system') {
    const { data, error } = await this.supabase
      .rpc('process_refund_request', {
        p_request_id: requestId,
        p_stripe_refund_id: stripeRefundId,
        p_processed_by: processedBy
      })

    if (error) throw error
    return data as boolean
  }

  async getRefundReasons() {
    try {
      const { data, error } = await this.supabase
        .from('refund_reasons')
        .select('*')
        .eq('is_active', true)
        .order('sort_order')

      if (error) {
        // If table doesn't exist, return default reasons
        if (error.code === 'PGRST205') {
          return [
            { reason_code: 'not_satisfied', display_text: 'サービスに満足できませんでした', sort_order: 1 },
            { reason_code: 'technical_issues', display_text: '技術的な問題がありました', sort_order: 2 },
            { reason_code: 'accidental_purchase', display_text: '間違って購入してしまいました', sort_order: 3 },
            { reason_code: 'changed_mind', display_text: '考えが変わりました', sort_order: 4 },
            { reason_code: 'financial_reasons', display_text: '経済的な理由', sort_order: 5 },
            { reason_code: 'found_alternative', display_text: '他のサービスを見つけました', sort_order: 6 },
            { reason_code: 'other', display_text: 'その他', sort_order: 99 }
          ]
        }
        throw error
      }
      return data || []
    } catch (err) {
      console.error('Failed to get refund reasons:', err)
      // Fallback to default reasons
      return [
        { reason_code: 'not_satisfied', display_text: 'サービスに満足できませんでした', sort_order: 1 },
        { reason_code: 'technical_issues', display_text: '技術的な問題がありました', sort_order: 2 },
        { reason_code: 'accidental_purchase', display_text: '間違って購入してしまいました', sort_order: 3 },
        { reason_code: 'changed_mind', display_text: '考えが変わりました', sort_order: 4 },
        { reason_code: 'financial_reasons', display_text: '経済的な理由', sort_order: 5 },
        { reason_code: 'found_alternative', display_text: '他のサービスを見つけました', sort_order: 6 },
        { reason_code: 'other', display_text: 'その他', sort_order: 99 }
      ]
    }
  }

  // Subscription Management
  async getSubscriptionDetails(userId: string) {
    const { data, error } = await this.supabase
      .rpc('get_subscription_details', {
        p_user_id: userId
      })

    if (error) throw error
    return data?.[0] || null
  }

  async cancelSubscription(params: {
    userId: string
    subscriptionId: string
    cancelImmediately?: boolean
    cancellationReason?: string
  }) {
    const { data, error } = await this.supabase
      .rpc('cancel_subscription', {
        p_user_id: params.userId,
        p_subscription_id: params.subscriptionId,
        p_cancel_immediately: params.cancelImmediately || false,
        p_cancellation_reason: params.cancellationReason || 'user_requested'
      })

    if (error) throw error
    return data?.[0] || null
  }

  async reactivateSubscription(userId: string, subscriptionId: string) {
    const { data, error } = await this.supabase
      .rpc('reactivate_subscription', {
        p_user_id: userId,
        p_subscription_id: subscriptionId
      })

    if (error) throw error
    return data?.[0] || null
  }

  // Billing History Management
  async getUserBillingHistory(userId: string, limit: number = 12) {
    const { data, error } = await this.supabase
      .rpc('get_user_billing_history', {
        p_user_id: userId,
        p_limit: limit
      })

    if (error) throw error
    return data || []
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
    const { data, error } = await this.supabase
      .rpc('create_billing_record', {
        p_user_id: params.userId,
        p_subscription_id: params.subscriptionId,
        p_stripe_invoice_id: params.stripeInvoiceId,
        p_amount_cents: params.amountCents,
        p_status: params.status,
        p_billing_date: params.billingDate,
        p_period_start: params.periodStart || null,
        p_period_end: params.periodEnd || null,
        p_description: params.description || null,
        p_payment_method_type: params.paymentMethodType || null,
        p_payment_method_brand: params.paymentMethodBrand || null,
        p_payment_method_last4: params.paymentMethodLast4 || null,
        p_invoice_pdf_url: params.invoicePdfUrl || null,
        p_invoice_number: params.invoiceNumber || null
      })

    if (error) throw error
    return data
  }

  async updateBillingRecordStatus(stripeInvoiceId: string, status: string) {
    const { data, error } = await this.supabase
      .from('billing_history')
      .update({ 
        status,
        updated_at: new Date().toISOString()
      })
      .eq('stripe_invoice_id', stripeInvoiceId)
      .select()
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  // Health check
  async healthCheck() {
    const { data, error } = await this.supabase
      .from('users')
      .select('count')
      .limit(1)

    if (error) throw error
    return { status: 'ok', timestamp: new Date().toISOString() }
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