import { GoogleGenerativeAI } from '@google/generative-ai'

// Gemini モデル設定
export const GEMINI_MODELS = {
  pro: 'gemini-2.5-pro-latest',
  flash: 'gemini-2.5-flash-latest',
  fallback: 'gemini-1.5-flash-8b'
} as const

export type GeminiModel = keyof typeof GEMINI_MODELS

// 温度設定（出力の一貫性制御）
export const TEMPERATURE_SETTINGS = {
  pro: 0.3,    // より一貫性のある出力
  flash: 0.5,  // 適度な創造性
  fallback: 0.4
} as const

// トークン制限
export const MAX_OUTPUT_TOKENS = {
  pro: 2048,
  flash: 1024,
  fallback: 512
} as const

// レート制限設定
export const RATE_LIMITS = {
  'gemini-2.5-pro-latest': {
    requestsPerMinute: 360,
    tokensPerMinute: 4000000
  },
  'gemini-2.5-flash-latest': {
    requestsPerMinute: 1000,
    tokensPerMinute: 4000000
  },
  'gemini-1.5-flash-8b': {
    requestsPerMinute: 1500,
    tokensPerMinute: 4000000
  }
} as const

// Geminiクライアントの初期化
class GeminiClient {
  private client: GoogleGenerativeAI
  private requestCounts: Map<string, { count: number; resetTime: number }>

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set in environment variables')
    }
    this.client = new GoogleGenerativeAI(apiKey)
    this.requestCounts = new Map()
  }

  // モデル取得（レート制限チェック付き）
  async getModel(modelType: GeminiModel = 'flash') {
    const modelName = GEMINI_MODELS[modelType]
    await this.checkRateLimit(modelName)
    
    const model = this.client.getGenerativeModel({
      model: modelName,
      generationConfig: {
        temperature: TEMPERATURE_SETTINGS[modelType],
        maxOutputTokens: MAX_OUTPUT_TOKENS[modelType],
        topP: 0.95,
        topK: 40,
      }
    })

    return model
  }

  // レート制限チェック
  private async checkRateLimit(modelName: string) {
    const now = Date.now()
    const rateLimit = RATE_LIMITS[modelName as keyof typeof RATE_LIMITS]
    
    if (!rateLimit) return

    const key = modelName
    const current = this.requestCounts.get(key) || { count: 0, resetTime: now + 60000 }

    // リセット時間を過ぎていたらカウントリセット
    if (now > current.resetTime) {
      this.requestCounts.set(key, { count: 1, resetTime: now + 60000 })
      return
    }

    // レート制限に達していたら待機
    if (current.count >= rateLimit.requestsPerMinute) {
      const waitTime = current.resetTime - now
      console.log(`Rate limit reached for ${modelName}. Waiting ${waitTime}ms...`)
      await new Promise(resolve => setTimeout(resolve, waitTime))
      this.requestCounts.set(key, { count: 1, resetTime: now + 60000 })
    } else {
      this.requestCounts.set(key, { count: current.count + 1, resetTime: current.resetTime })
    }
  }

  // JSON生成用の安全なプロンプト実行
  async generateJSON<T>(
    modelType: GeminiModel,
    prompt: string,
    retries: number = 3
  ): Promise<T | null> {
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const model = await this.getModel(modelType)
        const result = await model.generateContent(prompt)
        const response = await result.response
        const text = response.text()
        
        // JSONを抽出（コードブロックや余分なテキストを除去）
        const jsonMatch = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/g)
        if (!jsonMatch) {
          throw new Error('No JSON found in response')
        }
        
        const jsonString = jsonMatch[0]
        const parsed = JSON.parse(jsonString)
        return parsed as T
      } catch (error) {
        console.error(`Attempt ${attempt + 1} failed:`, error)
        
        // 最後の試行でなければフォールバックモデルを試す
        if (attempt === retries - 1) {
          if (modelType === 'pro') {
            console.log('Falling back to flash model...')
            return this.generateJSON<T>('flash', prompt, 1)
          } else if (modelType === 'flash') {
            console.log('Falling back to fallback model...')
            return this.generateJSON<T>('fallback', prompt, 1)
          }
        }
        
        // リトライ前に少し待機
        await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)))
      }
    }
    
    return null
  }

  // バッチ処理（複数のプロンプトを効率的に処理）
  async generateBatch<T>(
    modelType: GeminiModel,
    prompts: string[]
  ): Promise<(T | null)[]> {
    const results: (T | null)[] = []
    
    for (const prompt of prompts) {
      const result = await this.generateJSON<T>(modelType, prompt)
      results.push(result)
      
      // バッチ処理の間隔を空ける
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    
    return results
  }
}

// シングルトンインスタンス
let geminiClient: GeminiClient | null = null

export function getGeminiClient(): GeminiClient {
  if (!geminiClient) {
    geminiClient = new GeminiClient()
  }
  return geminiClient
}