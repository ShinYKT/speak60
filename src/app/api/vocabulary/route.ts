// Public vocabulary API for /vocabulary page
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    console.log('📡 [GET /api/vocabulary] Starting request')
    
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const tag = searchParams.get('tag') || ''
    
    // 今は語彙テーブル未移行のため、空の結果を返す（UIは空表示で安定）
    const offset = (page - 1) * limit

    const where: any = { is_active: true }
    if (search) {
      where.OR = [
        { word: { contains: search, mode: 'insensitive' } },
        { word_japanese: { contains: search } },
      ]
    }
    if (category) where.primary_category = category
    if (tag) {
      where.tagRelations = { some: { tag: { name: { equals: tag } } } }
    }

    const [total, rows] = await Promise.all([
      prisma.vocabularyWord.count({ where }),
      prisma.vocabularyWord.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: offset,
        take: limit,
        include: {
          meanings: { include: { example: true } },
          wordFamily: true,
          collocations: true,
          audio: true,
          learningNotes: true,
          tagRelations: { include: { tag: true } },
        },
      }),
    ])

    const transformedData = rows.map((word) => {
      const sortedMeanings = [...word.meanings].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
      const primaryMeaning = sortedMeanings[0]
      const primaryExample = primaryMeaning?.example || null

      return {
        id: word.id,
        word: word.word,
        wordJapanese: word.word_japanese,
        phonetic: word.phonetic,
        cefr: word.cefr || 'A1',
        category: word.primary_category || 'basic',
        partOfSpeech: primaryMeaning?.part_of_speech || 'noun',
        definition: primaryMeaning?.definition || '',
        definitionJa: primaryMeaning?.definition_japanese || '',
        example: primaryExample?.english || '',
        exampleJa: primaryExample?.japanese || '',
        allMeanings: sortedMeanings.map((m) => ({
          id: m.id,
          part_of_speech: m.part_of_speech,
          definition: m.definition,
          definition_japanese: m.definition_japanese,
          order_index: m.order_index,
          example: m.example ? { id: m.example.id, english: m.example.english, japanese: m.example.japanese } : null,
        })),
        wordFamily: word.wordFamily,
        collocations: word.collocations,
        audio: word.audio,
        learningNote: word.learningNotes?.[0]?.note || null,
        tags: word.tagRelations?.map((tr) => tr.tag) || [],
        created_at: word.created_at,
      }
    })

    const response = {
      data: transformedData,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: offset + limit < total,
      },
      filters: { search, category, tag },
    }
    return NextResponse.json(response)
  } catch (error: any) {
    console.error('❌ [GET /api/vocabulary] Error:', error)
    return NextResponse.json({ 
      error: 'サーバーエラー',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 })
  }
}
export const dynamic = 'force-dynamic'
