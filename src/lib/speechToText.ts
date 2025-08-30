// Speech-to-Text integration for pronunciation scoring
// Using Google Cloud Speech-to-Text API with per-second billing

interface STTConfig {
  apiKey: string
  language: string
  sampleRate: number
  encoding: string
}

interface STTResult {
  transcript: string
  confidence: number
  words?: Array<{
    word: string
    startTime: number
    endTime: number
    confidence: number
  }>
}

interface STTError {
  error: string
  code?: number
  details?: string
}

// Convert audio blob to base64 for API
async function audioToBase64(audioBlob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1]
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(audioBlob)
  })
}

// Convert WebM to WAV for better compatibility
async function convertWebMToWAV(audioBlob: Blob): Promise<Blob> {
  // For now, return as-is. In production, consider using a converter library
  // or server-side conversion for better compatibility
  return audioBlob
}

// Google Cloud Speech-to-Text API call
export async function transcribeAudio(
  audioBlob: Blob,
  targetPhrase: string
): Promise<STTResult | STTError> {
  try {
    // Convert audio for processing
    const processedAudio = await convertWebMToWAV(audioBlob)
    const audioBase64 = await audioToBase64(processedAudio)
    
    const config: STTConfig = {
      apiKey: process.env.GOOGLE_CLOUD_STT_API_KEY || '',
      language: 'en-US',
      sampleRate: 48000, // WebM default
      encoding: 'WEBM_OPUS'
    }
    
    if (!config.apiKey) {
      return { error: 'Google Cloud STT API key not configured' }
    }
    
    // Prepare request payload
    const requestBody = {
      config: {
        encoding: config.encoding,
        sampleRateHertz: config.sampleRate,
        languageCode: config.language,
        enableWordTimeOffsets: true, // For detailed word analysis
        enableAutomaticPunctuation: false,
        model: 'latest_short', // Optimized for short audio clips
        useEnhanced: true // Better accuracy for speech recognition
      },
      audio: {
        content: audioBase64
      }
    }
    
    // Call Google Cloud Speech-to-Text API
    const response = await fetch(
      `https://speech.googleapis.com/v1/speech:recognize?key=${config.apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      }
    )
    
    if (!response.ok) {
      const errorData = await response.json()
      return {
        error: 'STT API request failed',
        code: response.status,
        details: errorData.error?.message || 'Unknown error'
      }
    }
    
    const result = await response.json()
    
    // Parse response
    if (!result.results || result.results.length === 0) {
      return {
        error: 'No speech detected in audio',
        code: 404
      }
    }
    
    const firstResult = result.results[0]
    const alternative = firstResult.alternatives[0]
    
    if (!alternative) {
      return {
        error: 'No transcription alternative found',
        code: 404
      }
    }
    
    // Extract word-level timing information
    const words = alternative.words?.map((word: any) => ({
      word: word.word,
      startTime: parseFloat(word.startTime?.replace('s', '') || '0'),
      endTime: parseFloat(word.endTime?.replace('s', '') || '0'),
      confidence: word.confidence || 0
    })) || []
    
    return {
      transcript: alternative.transcript.trim(),
      confidence: alternative.confidence || 0,
      words
    }
    
  } catch (error) {
    console.error('STT transcription error:', error)
    return {
      error: 'Failed to transcribe audio',
      details: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Mock STT for development (when API key not available)
export function mockTranscribeAudio(
  audioBlob: Blob,
  targetPhrase: string
): Promise<STTResult> {
  return new Promise((resolve) => {
    // Simulate API delay
    setTimeout(() => {
      // Mock result with slight variations from target phrase
      const words = targetPhrase.split(' ').map((word, index) => ({
        word: word.replace(/[.,!?]/, ''), // Remove punctuation
        startTime: index * 0.5,
        endTime: (index + 1) * 0.5,
        confidence: 0.8 + Math.random() * 0.2 // Random confidence 0.8-1.0
      }))
      
      resolve({
        transcript: targetPhrase,
        confidence: 0.85 + Math.random() * 0.15, // Random confidence 0.85-1.0
        words
      })
    }, 1500) // Simulate 1.5s processing time
  })
}

// Estimate STT cost (for monitoring)
export function estimateSTTCost(durationSeconds: number): number {
  // Google Cloud Speech-to-Text pricing (as of 2024)
  // Standard model: $0.006 per 15-second interval
  // We use per-second billing providers, so this is just an estimate
  const costPerSecond = 0.006 / 15
  return durationSeconds * costPerSecond
}

// Validate audio for STT processing
export function validateAudioForSTT(audioBlob: Blob): {
  valid: boolean
  error?: string
} {
  // Check file size (max 10MB for Google Cloud STT)
  const maxSize = 10 * 1024 * 1024 // 10MB
  if (audioBlob.size > maxSize) {
    return {
      valid: false,
      error: 'Audio file too large (max 10MB)'
    }
  }
  
  // Check duration (we limit to 10 seconds for cost control)
  // Note: We can't check duration from Blob directly, this would be done during recording
  
  return { valid: true }
}