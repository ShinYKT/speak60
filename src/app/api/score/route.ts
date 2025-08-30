import { NextRequest, NextResponse } from 'next/server'
import { sttService } from '@/lib/sttProvider'
import { scorePronunciation } from '@/lib/pronunciationScoring'
import { db } from '@/lib/database'
import { storeAudioFile, markScoringCompleted, startAutoCleanup } from '@/lib/audioStorage'
import { headers } from 'next/headers'
import { securityMiddleware, secureResponse, validateInput } from '@/middleware/security'
import { logSecurityEvent, getClientIP } from '@/lib/security'

// Start auto-cleanup when server starts
startAutoCleanup()

// Mock phrase data (in production, this would come from database)
const mockPhrase = {
  id: 'ph001',
  dayIndex: 1,
  text: 'Hello, how are you today?',
  jp: 'こんにちは、今日はいかがですか？',
  hint: '\'how\'の/h/音と\'are\'の/r/音をしっかりと発音しましょう',
  audioUrl: '/audio/ph001.opus',
  wpmTarget: 120,
  targets: ['/h/', '/r/', 'linking'],
  pitchSeries: [150, 160, 155, 140, 145, 150]
}

export async function POST(request: NextRequest) {
  try {
    // Apply security middleware first
    const securityCheck = await securityMiddleware(request)
    if (securityCheck) return securityCheck

    const formData = await request.formData()
    const audioFile = formData.get('audio') as File
    const phraseId = formData.get('phraseId') as string
    const anonymousId = formData.get('anonymousId') as string
    const fingerprint = formData.get('fingerprint') as string
    const userId = formData.get('userId') as string | null

    // Sanitize string inputs
    const sanitizedInputs = validateInput({
      phraseId,
      anonymousId,
      fingerprint,
      userId
    })
    
    // Log scoring attempt
    await logSecurityEvent({
      event_type: 'scoring_attempt',
      user_id: sanitizedInputs.userId,
      ip_address: getClientIP(request),
      user_agent: request.headers.get('user-agent'),
      details: {
        phrase_id: sanitizedInputs.phraseId,
        anonymous_id: sanitizedInputs.anonymousId,
        audio_size: audioFile?.size,
        audio_type: audioFile?.type
      }
    })
    
    if (!audioFile) {
      return secureResponse({ error: 'Audio file is required' }, 400)
    }
    
    if (!sanitizedInputs.phraseId) {
      return secureResponse({ error: 'Phrase ID is required' }, 400)
    }

    // Validate audio file size and type
    const maxFileSize = 10 * 1024 * 1024 // 10MB
    if (audioFile.size > maxFileSize) {
      await logSecurityEvent({
        event_type: 'large_file_upload_blocked',
        user_id: sanitizedInputs.userId,
        ip_address: getClientIP(request),
        user_agent: request.headers.get('user-agent'),
        details: { file_size: audioFile.size, max_allowed: maxFileSize }
      })
      return secureResponse({ error: 'File size too large' }, 413)
    }
    
    // Get client IP
    const headersList = headers()
    const forwarded = headersList.get('x-forwarded-for')
    const realIP = headersList.get('x-real-ip')
    const ipAddress = forwarded 
      ? forwarded.split(',')[0].trim() 
      : realIP || 'unknown'
    
    // Check attempt limits
    if (!userId) {
      // Anonymous user - check free attempt limit
      if (!anonymousId) {
        return NextResponse.json(
          { error: 'Anonymous ID is required for free attempts' },
          { status: 400 }
        )
      }
      
      const canAttempt = await db.checkAnonymousRateLimit({
        anonymousId,
        fingerprint,
        ipAddress
      })
      
      if (!canAttempt) {
        return NextResponse.json(
          { error: 'Free attempt limit exceeded. Please subscribe to continue.' },
          { status: 403 }
        )
      }
    }
    
    // Convert file to blob for processing and storage
    const audioBlob = new Blob([await audioFile.arrayBuffer()], { type: audioFile.type })
    
    // Store audio file temporarily (24-hour expiration)
    let storedFile
    try {
      storedFile = await storeAudioFile({
        audioBlob,
        userId,
        anonymousId,
        phraseId,
        originalName: audioFile.name
      })
      
      console.log('Stored audio file:', storedFile.id, 'expires at', new Date(storedFile.expiresAt).toISOString())
      
    } catch (storageError) {
      console.error('Failed to store audio file:', storageError)
      return NextResponse.json(
        { error: storageError instanceof Error ? storageError.message : 'Failed to store audio file' },
        { status: 400 }
      )
    }
    
    // Get phrase data (mock for now)
    const phrase = mockPhrase // In production: await getPhraseById(phraseId)
    
    if (!phrase) {
      return NextResponse.json(
        { error: 'Phrase not found' },
        { status: 404 }
      )
    }
    
    // Estimate audio duration (rough estimate based on file size)
    // In production, extract actual duration from audio metadata
    const estimatedDuration = Math.min(audioBlob.size / 16000, 10) // Max 10 seconds
    
    // Transcribe audio using STT service
    const sttResponse = await sttService.transcribe(audioBlob, phrase.text, {
      language: 'en-US'
    })
    
    // Record STT usage for monitoring
    try {
      await db.recordSTTUsage({
        userId,
        anonymousId,
        provider: sttResponse.provider,
        audioFileId: storedFile.id,
        audioDurationSeconds: sttResponse.usageInfo.durationSeconds,
        fileSizeBytes: audioBlob.size,
        audioFormat: audioFile.type || 'webm',
        transcriptLength: 'error' in sttResponse.result ? undefined : sttResponse.result.transcript.length,
        confidenceScore: 'error' in sttResponse.result ? undefined : sttResponse.result.confidence,
        wordCount: 'error' in sttResponse.result ? undefined : sttResponse.result.words?.length,
        processingTimeMs: 'error' in sttResponse.result ? undefined : sttResponse.result.processingTimeMs,
        success: !('error' in sttResponse.result),
        errorCode: 'error' in sttResponse.result ? String(sttResponse.result.code) : undefined,
        errorMessage: 'error' in sttResponse.result ? sttResponse.result.error : undefined
      })
    } catch (usageError) {
      console.error('Failed to record STT usage:', usageError)
      // Don't fail the request if usage tracking fails
    }
    
    // Check if STT was successful
    if ('error' in sttResponse.result) {
      return NextResponse.json(
        { 
          error: sttResponse.result.error, 
          details: sttResponse.result.details,
          code: sttResponse.result.code 
        },
        { status: 500 }
      )
    }
    
    const sttResult = sttResponse.result
    
    // Calculate pronunciation score
    const scoringResult = scorePronunciation(sttResult, phrase, estimatedDuration)
    
    // Mark audio file as scoring completed
    markScoringCompleted(storedFile.id, scoringResult)
    
    // Record the attempt
    await db.storeScoringAttempt({
      userId,
      anonymousId,
      phraseId,
      audioFileId: storedFile.id,
      scoreTotal: scoringResult.total,
      scoreWords: scoringResult.words,
      scorePronunciation: scoringResult.pron,
      scoreIntonation: scoringResult.intonation,
      scorePace: scoringResult.pace,
      transcript: sttResult.transcript,
      confidence: sttResult.confidence,
      recordingDuration: estimatedDuration,
      processingTime: sttResult.processingTimeMs,
      sttService: sttResponse.provider
    })
    
    // Log successful scoring
    await logSecurityEvent({
      event_type: 'scoring_completed',
      user_id: sanitizedInputs.userId,
      ip_address: getClientIP(request),
      user_agent: request.headers.get('user-agent'),
      details: {
        phrase_id: sanitizedInputs.phraseId,
        score_total: scoringResult.total,
        processing_time: estimatedDuration,
        stt_service: sttResponse.provider
      }
    })

    // Return scoring results
    return secureResponse({
      success: true,
      score: scoringResult,
      transcript: sttResult.transcript,
      confidence: sttResult.confidence,
      phrase: {
        id: phrase.id,
        text: phrase.text,
        jp: phrase.jp
      },
      metadata: {
        processingTime: estimatedDuration,
        sttService: sttResponse.provider,
        userId: sanitizedInputs.userId || null,
        anonymousId: sanitizedInputs.anonymousId || null,
        audioFileId: storedFile.id,
        audioExpiresAt: new Date(storedFile.expiresAt).toISOString()
      }
    })
    
  } catch (error) {
    console.error('Scoring API error:', error)
    
    // Log security error
    await logSecurityEvent({
      event_type: 'scoring_error',
      user_id: null,
      ip_address: getClientIP(request),
      user_agent: request.headers.get('user-agent'),
      details: {
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    })
    
    return secureResponse(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      500
    )
  }
}

// Health check endpoint
export async function GET() {
  return secureResponse({
    status: 'ok',
    service: 'pronunciation-scoring',
    timestamp: new Date().toISOString(),
    features: {
      sttEnabled: !!process.env.GOOGLE_CLOUD_STT_API_KEY,
      mockMode: process.env.NODE_ENV !== 'production'
    }
  })
}