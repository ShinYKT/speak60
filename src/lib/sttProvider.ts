/**
 * STT (Speech-to-Text) Provider Abstraction Layer
 * Supports multiple STT providers with unified interface
 */

export interface STTConfig {
  language: string
  sampleRate: number
  encoding: string
  enableWordTimeOffsets?: boolean
  model?: string
}

export interface STTResult {
  transcript: string
  confidence: number
  processingTimeMs: number
  words?: Array<{
    word: string
    startTime: number
    endTime: number
    confidence: number
  }>
}

export interface STTError {
  error: string
  code?: number | string
  details?: string
  retryable?: boolean
}

export interface STTUsageInfo {
  provider: string
  durationSeconds: number
  fileSizeBytes: number
  estimatedCostUSD: number
  billingUnits: number
}

export abstract class STTProvider {
  abstract readonly name: string
  abstract readonly costPerSecond: number
  abstract readonly minBillingUnit: number

  abstract transcribe(
    audioBlob: Blob, 
    config: STTConfig
  ): Promise<STTResult | STTError>

  estimateCost(durationSeconds: number): number {
    const billingDuration = Math.max(durationSeconds, this.minBillingUnit)
    const billingUnits = Math.ceil(billingDuration / this.minBillingUnit) * this.minBillingUnit
    return billingUnits * this.costPerSecond
  }

  validateAudio(audioBlob: Blob): { valid: boolean; error?: string } {
    // Common validation logic
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (audioBlob.size > maxSize) {
      return {
        valid: false,
        error: `Audio file too large (${Math.round(audioBlob.size / 1024 / 1024)}MB, max 10MB)`
      }
    }
    return { valid: true }
  }

  protected async audioToBase64(audioBlob: Blob): Promise<string> {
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
}

/**
 * Google Cloud Speech-to-Text Provider
 */
export class GoogleSTTProvider extends STTProvider {
  readonly name = 'google-cloud'
  readonly costPerSecond = 0.006 / 15 // $0.006 per 15-second interval
  readonly minBillingUnit = 15 // 15-second minimum billing

  private apiKey: string

  constructor(apiKey: string) {
    super()
    this.apiKey = apiKey
  }

  async transcribe(audioBlob: Blob, config: STTConfig): Promise<STTResult | STTError> {
    const startTime = Date.now()
    
    try {
      const audioBase64 = await this.audioToBase64(audioBlob)
      
      const requestBody = {
        config: {
          encoding: config.encoding,
          sampleRateHertz: config.sampleRate,
          languageCode: config.language,
          enableWordTimeOffsets: config.enableWordTimeOffsets ?? true,
          enableAutomaticPunctuation: false,
          model: config.model || 'latest_short',
          useEnhanced: true
        },
        audio: {
          content: audioBase64
        }
      }
      
      const response = await fetch(
        `https://speech.googleapis.com/v1/speech:recognize?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody)
        }
      )
      
      const processingTimeMs = Date.now() - startTime
      
      if (!response.ok) {
        const errorData = await response.json()
        return {
          error: 'Google STT API request failed',
          code: response.status,
          details: errorData.error?.message || 'Unknown error',
          retryable: response.status >= 500
        }
      }
      
      const result = await response.json()
      
      if (!result.results || result.results.length === 0) {
        return {
          error: 'No speech detected in audio',
          code: 'NO_SPEECH_DETECTED',
          retryable: false
        }
      }
      
      const firstResult = result.results[0]
      const alternative = firstResult.alternatives[0]
      
      if (!alternative) {
        return {
          error: 'No transcription alternative found',
          code: 'NO_ALTERNATIVES',
          retryable: false
        }
      }
      
      const words = alternative.words?.map((word: any) => ({
        word: word.word,
        startTime: parseFloat(word.startTime?.replace('s', '') || '0'),
        endTime: parseFloat(word.endTime?.replace('s', '') || '0'),
        confidence: word.confidence || 0
      })) || []
      
      return {
        transcript: alternative.transcript.trim(),
        confidence: alternative.confidence || 0,
        processingTimeMs,
        words
      }
      
    } catch (error) {
      return {
        error: 'Network or processing error',
        details: error instanceof Error ? error.message : 'Unknown error',
        retryable: true
      }
    }
  }
}

/**
 * Mock STT Provider for Development
 */
export class MockSTTProvider extends STTProvider {
  readonly name = 'mock'
  readonly costPerSecond = 0 // No cost for mock
  readonly minBillingUnit = 1

  async transcribe(audioBlob: Blob, config: STTConfig): Promise<STTResult> {
    const startTime = Date.now()
    
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000))
    
    const processingTimeMs = Date.now() - startTime
    
    // Generate mock transcript (in production, this would use a target phrase)
    const mockWords = ['hello', 'how', 'are', 'you', 'today']
    const words = mockWords.map((word, index) => ({
      word,
      startTime: index * 0.5,
      endTime: (index + 1) * 0.5,
      confidence: 0.8 + Math.random() * 0.2
    }))
    
    return {
      transcript: mockWords.join(' '),
      confidence: 0.85 + Math.random() * 0.15,
      processingTimeMs,
      words
    }
  }
}

/**
 * STT Service Manager
 * Manages provider selection and fallback logic
 */
export class STTService {
  private providers: STTProvider[] = []
  private primaryProvider?: STTProvider

  constructor() {
    this.initializeProviders()
  }

  private initializeProviders() {
    // Always add mock provider
    this.providers.push(new MockSTTProvider())
    
    // Add Google provider if configured
    const googleApiKey = process.env.GOOGLE_CLOUD_STT_API_KEY
    if (googleApiKey && googleApiKey !== 'your_google_api_key') {
      const googleProvider = new GoogleSTTProvider(googleApiKey)
      this.providers.push(googleProvider)
      
      // Use Google as primary in production
      if (process.env.NODE_ENV === 'production') {
        this.primaryProvider = googleProvider
      }
    }
    
    // Default to mock if no primary provider set
    if (!this.primaryProvider) {
      this.primaryProvider = this.providers.find(p => p.name === 'mock')
    }
  }

  async transcribe(
    audioBlob: Blob,
    targetPhrase: string,
    options: {
      preferredProvider?: string
      language?: string
      retryCount?: number
    } = {}
  ): Promise<{
    result: STTResult | STTError
    provider: string
    usageInfo: STTUsageInfo
  }> {
    const {
      preferredProvider,
      language = 'en-US',
      retryCount = 1
    } = options

    // Select provider
    let provider = this.primaryProvider!
    if (preferredProvider) {
      const requestedProvider = this.providers.find(p => p.name === preferredProvider)
      if (requestedProvider) {
        provider = requestedProvider
      }
    }

    // Validate audio
    const validation = provider.validateAudio(audioBlob)
    if (!validation.valid) {
      return {
        result: {
          error: validation.error!,
          code: 'INVALID_AUDIO',
          retryable: false
        },
        provider: provider.name,
        usageInfo: {
          provider: provider.name,
          durationSeconds: 0,
          fileSizeBytes: audioBlob.size,
          estimatedCostUSD: 0,
          billingUnits: 0
        }
      }
    }

    // Estimate duration (rough approximation)
    const estimatedDuration = Math.min(audioBlob.size / 16000, 10)
    
    // Configure STT
    const config: STTConfig = {
      language,
      sampleRate: 48000,
      encoding: 'WEBM_OPUS',
      enableWordTimeOffsets: true,
      model: 'latest_short'
    }

    // Attempt transcription with retry logic
    let lastError: STTError | null = null
    
    for (let attempt = 0; attempt <= retryCount; attempt++) {
      const result = await provider.transcribe(audioBlob, config)
      
      if ('error' in result) {
        lastError = result
        
        // Don't retry if not retryable
        if (!result.retryable) {
          break
        }
        
        // Wait before retry (exponential backoff)
        if (attempt < retryCount) {
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt)))
        }
      } else {
        // Success!
        return {
          result,
          provider: provider.name,
          usageInfo: {
            provider: provider.name,
            durationSeconds: estimatedDuration,
            fileSizeBytes: audioBlob.size,
            estimatedCostUSD: provider.estimateCost(estimatedDuration),
            billingUnits: Math.ceil(estimatedDuration / provider.minBillingUnit) * provider.minBillingUnit
          }
        }
      }
    }

    // All attempts failed
    return {
      result: lastError!,
      provider: provider.name,
      usageInfo: {
        provider: provider.name,
        durationSeconds: estimatedDuration,
        fileSizeBytes: audioBlob.size,
        estimatedCostUSD: 0, // No cost for failed requests
        billingUnits: 0
      }
    }
  }

  getAvailableProviders(): string[] {
    return this.providers.map(p => p.name)
  }

  getCurrentProvider(): string {
    return this.primaryProvider?.name || 'none'
  }
}

// Export singleton instance
export const sttService = new STTService()