import { NextRequest, NextResponse } from 'next/server'
import { VocabularyGenerator } from '@/lib/vocabulary-generation/generator'
import { VocabularyDBSaver } from '@/lib/vocabulary-generation/db-saver'
import { isNGSLWord, getNGSLStats } from '@/lib/vocabulary-generation/ngsl-checker'

// レート制限用のメモリストア（本番環境ではRedis等を使用推奨）
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

// レート制限チェック
function checkRateLimit(identifier: string): boolean {
  const now = Date.now()
  const limit = 10 // 1分あたり10単語まで
  const windowMs = 60000 // 1分

  const current = rateLimitStore.get(identifier)
  
  if (!current || now > current.resetTime) {
    rateLimitStore.set(identifier, { count: 1, resetTime: now + windowMs })
    return true
  }

  if (current.count >= limit) {
    return false
  }

  rateLimitStore.set(identifier, { count: current.count + 1, resetTime: current.resetTime })
  return true
}

export async function POST(request: NextRequest) {
  try {
    // リクエストボディを取得
    const body = await request.json()
    const { word, options = {} } = body

    // 入力検証
    if (!word || typeof word !== 'string') {
      return NextResponse.json(
        { error: '単語が指定されていません' },
        { status: 400 }
      )
    }

    // 単語の正規化と検証
    const normalizedWord = word.trim().toLowerCase()
    if (normalizedWord.length < 1 || normalizedWord.length > 100) {
      return NextResponse.json(
        { error: '単語は1文字以上100文字以下で入力してください' },
        { status: 400 }
      )
    }

    // 英単語の基本的な検証（英字とハイフン、アポストロフィのみ許可）
    if (!/^[a-z][a-z\-']*$/.test(normalizedWord)) {
      return NextResponse.json(
        { error: '有効な英単語を入力してください' },
        { status: 400 }
      )
    }

    // レート制限チェック（IPアドレスベース）
    const clientIp = request.headers.get('x-forwarded-for') || 'unknown'
    if (!checkRateLimit(clientIp)) {
      return NextResponse.json(
        { error: 'レート制限に達しました。1分後に再試行してください' },
        { status: 429 }
      )
    }

    // NGSL統計を取得
    const ngslStats = await getNGSLStats()
    console.log(`NGSL stats: ${ngslStats.totalWords} words loaded`)

    // AI生成開始
    const generator = new VocabularyGenerator()
    const generationResult = await generator.generate(normalizedWord)

    if (!generationResult.success || !generationResult.data) {
      return NextResponse.json(
        {
          error: generationResult.error || 'AI生成に失敗しました',
          progress: generationResult.progress,
          timeMs: generationResult.totalTimeMs
        },
        { status: 500 }
      )
    }

    // DB保存
    const saver = new VocabularyDBSaver()
    const saveResult = await saver.save(generationResult.data)

    if (!saveResult.success) {
      return NextResponse.json(
        {
          error: saveResult.error || 'データベース保存に失敗しました',
          generationSuccess: true,
          generatedData: generationResult.data,
          progress: generationResult.progress,
          timeMs: generationResult.totalTimeMs
        },
        { status: 500 }
      )
    }

    // 完全なデータを取得
    let completeData = null
    if (saveResult.vocabularyId) {
      completeData = await saver.getCompleteVocabularyData(saveResult.vocabularyId)
    }

    // NGSLチェック
    const isNGSL = await isNGSLWord(normalizedWord)

    // 成功レスポンス
    return NextResponse.json({
      success: true,
      vocabularyId: saveResult.vocabularyId,
      word: completeData || generationResult.data,
      isNGSL,
      metadata: {
        generationTimeMs: generationResult.totalTimeMs,
        progress: generationResult.progress,
        saveDetails: saveResult.details,
        ngslStats
      },
      message: `単語「${normalizedWord}」を正常に生成・保存しました${isNGSL ? '（NGSL 必須単語2800）' : ''}`
    })

  } catch (error) {
    console.error('AI generation error:', error)
    
    // エラーレスポンス
    return NextResponse.json(
      {
        error: 'サーバーエラーが発生しました',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// オプション：生成状況確認用エンドポイント
export async function GET(request: NextRequest) {
  try {
    const ngslStats = await getNGSLStats()
    
    return NextResponse.json({
      status: 'ready',
      ngslStats,
      rateLimit: {
        requestsPerMinute: 10,
        message: '1分あたり最大10単語まで生成可能です'
      },
      supportedModels: {
        pro: 'gemini-2.5-pro-latest',
        flash: 'gemini-2.5-flash-latest'
      }
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Status check failed' },
      { status: 500 }
    )
  }
}