import { NextRequest, NextResponse } from 'next/server'
import { sttService } from '@/lib/sttProvider'
import { scorePronunciation } from '@/lib/pronunciationScoring'
import { db } from '@/lib/database'
import { storeAudioFile, markScoringCompleted, startAutoCleanup } from '@/lib/audioStorage'
import { headers } from 'next/headers'
import { securityMiddleware, secureResponse, validateInput } from '@/middleware/security'
import { logSecurityEvent, getClientIP } from '@/lib/security'
// Dynamic import music-metadata only when needed (server-side only)

// Start auto-cleanup when server starts
startAutoCleanup()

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
    
    const audioBuffer = Buffer.from(await audioFile.arrayBuffer());
    const audioBlob = new Blob([audioBuffer], { type: audioFile.type });
    
    // Store audio file temporarily (24-hour expiration)
    // ... (storage logic remains the same)

    // Get phrase data from database
    const phrase = await db.getPhraseById(sanitizedInputs.phraseId);
    
    if (!phrase) {
      return NextResponse.json(
        { error: 'Phrase not found' },
        { status: 404 }
      );
    }
    
    // Extract actual audio duration from metadata
    let audioDuration: number;
    try {
      const mm = await import('music-metadata');
      const metadata = await mm.parseBuffer(audioBuffer, audioFile.type);
      audioDuration = Math.min(metadata.format.duration || 10, 10); // Max 10 seconds
    } catch (metadataError) {
      console.warn('Failed to extract audio metadata, using estimate:', metadataError);
      audioDuration = Math.min(audioBlob.size / 16000, 10);
    }
    
    // Transcribe audio using STT service
    const sttResponse = await sttService.transcribe(audioBlob, phrase.text, {
      language: 'en-US'
    });
    
    // ... (STT usage recording remains the same)

    if ('error' in sttResponse.result) {
      // ... (error handling remains the same)
    }
    
    const sttResult = sttResponse.result;
    
    // Calculate pronunciation score
    const scoringResult = await scorePronunciation(audioBuffer, sttResult, phrase, audioDuration);
    
    // Mark audio file as scoring completed
    markScoringCompleted(storedFile.id, scoringResult);
    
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
      recordingDuration: audioDuration,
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
        processing_time: audioDuration,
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
        processingTime: audioDuration,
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