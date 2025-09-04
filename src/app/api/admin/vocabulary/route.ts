// Admin vocabulary management API - Unified Supabase Client version
import { NextRequest, NextResponse } from 'next/server'
import { isNGSLWord } from '@/lib/ngsl-data'
import { prisma } from '@/lib/prisma'

// Prismaクライアントを使用するように変更
// Supabaseクライアントの作成関数を削除

export async function GET() {
  try {
    console.log('📡 [GET /api/admin/vocabulary] Starting request')
    
    // Prismaを使用してデータを取得
    const vocabularyData = await prisma.vocabularyWord.findMany({
      where: {
        isActive: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        meanings: {
          include: {
            examples: true
          },
          orderBy: {
            orderIndex: 'asc'
          }
        },
        wordFamily: true,
        collocations: true,
        audio: true,
        learningNotes: true,
        tagRelations: {
          include: {
            tag: true
          }
        }
      }
    })
    
    console.log('✅ [GET /api/admin/vocabulary] Successfully fetched', vocabularyData.length, 'records')
    
    // Transform the data to match the expected format
    const transformedData = vocabularyData.map(word => {
      const sortedMeanings = word.meanings || []
      const primaryMeaning = sortedMeanings[0]
      const primaryExample = primaryMeaning?.examples?.[0]
      
      return {
        id: word.id,
        word: word.word,
        wordJapanese: word.wordJapanese,
        phonetic: word.phonetic,
        cefr: word.cefr,
        category: word.primaryCategory,
        
        // Legacy fields for backward compatibility
        partOfSpeech: primaryMeaning?.partOfSpeech || 'noun',
        definition: primaryMeaning?.definition || '',
        definitionJa: primaryMeaning?.definitionJapanese || '',
        example: primaryExample?.english || '',
        exampleJa: primaryExample?.japanese || '',
        
        // New multi-meaning support
        allMeanings: sortedMeanings.map((meaning) => ({
          id: meaning.id,
          part_of_speech: meaning.partOfSpeech,
          definition: meaning.definition,
          definition_japanese: meaning.definitionJapanese,
          order_index: meaning.orderIndex,
          example: meaning.examples?.[0] || null
        })),
        
        // Word family
        wordFamily: word.wordFamily || [],
        
        // Collocations
        collocations: word.collocations || [],
        
        // Audio
        audio: word.audio || [],
        
        // Learning notes
        learningNote: word.learningNotes?.[0]?.note || null,
        
        // Tags
        tags: word.tagRelations?.map(tr => tr.tag) || [],
        
        // Metadata for compatibility
        is_active: word.isActive,
        created_at: word.createdAt,
        updated_at: word.updatedAt
      }
    })
    
    return NextResponse.json(transformedData)
  } catch (error: any) {
    console.error('❌ [GET /api/admin/vocabulary] Error:', error)
    return NextResponse.json({ 
      error: 'サーバーエラー',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('📝 [POST /api/admin/vocabulary] Request body:', body)
    
    // Map category to enum value
    const mapCategoryToEnum = (category: string): string => {
      const mappings: Record<string, string> = {
        'basic': 'basic',
        'actions': 'actions',
        'descriptions': 'descriptions',
        'things': 'things',
        'people': 'people',
        'time': 'time_space',
        'emotions': 'emotions',
        'nature': 'nature',
        'food': 'food',
        'home': 'home',
        'work': 'work',
        'society': 'society'
      }
      return mappings[category] || 'basic'
    }
    
    // Map difficulty levels to CEFR levels
    const mapDifficultyToCEFR = (difficulty: string): string => {
      const mappings: Record<string, string> = {
        'easy': 'A1',
        'basic': 'A1',
        'medium': 'B1',
        'intermediate': 'B2',
        'hard': 'C1',
        'advanced': 'C2'
      }
      return mappings[difficulty] || 'B1'
    }
    
    // Prismaを使用して語彙データを挿入
    const vocabularyData = await prisma.vocabularyWord.create({
      data: {
        word: body.word,
        wordJapanese: body.wordJapanese || body.word,
        phonetic: body.phonetic,
        cefr: mapDifficultyToCEFR(body.difficulty || body.cefr),
        primaryCategory: mapCategoryToEnum(body.category)
      }
    })
    
    const vocabularyId = vocabularyData.id
    
    // Insert meanings and examples
    if (body.allMeanings && Array.isArray(body.allMeanings)) {
      for (const [index, meaning] of body.allMeanings.entries()) {
        // Insert meaning using Prisma
        const meaningData = await prisma.vocabularyMeaning.create({
          data: {
            vocabularyId: vocabularyId,
            partOfSpeech: meaning.partOfSpeech,
            definition: meaning.definition,
            definitionJapanese: meaning.definitionJapanese,
            orderIndex: index
          }
        })
        
        // Insert example for this meaning
        if (meaning.example) {
          await prisma.vocabularyExample.create({
            data: {
              meaningId: meaningData.id,
              english: meaning.example.english,
              japanese: meaning.example.japanese
            }
          })
        }
      }
    } else {
      // Handle legacy single meaning format
      const meaningData = await prisma.vocabularyMeaning.create({
        data: {
          vocabularyId: vocabularyId,
          partOfSpeech: body.partOfSpeech || 'noun',
          definition: body.definition || '',
          definitionJapanese: body.definitionJa || '',
          orderIndex: 0
        }
      })
      
      if (body.example || body.exampleJa) {
        await prisma.vocabularyExample.create({
          data: {
            meaningId: meaningData.id,
            english: body.example || '',
            japanese: body.exampleJa || ''
          }
        })
      }
    }
    
    // Insert word family if provided
    if (body.wordFamily && Array.isArray(body.wordFamily)) {
      const wordFamilyData = body.wordFamily.map((family: any) => ({
        vocabularyId: vocabularyId,
        relationType: family.relation_type,
        wordForm: family.word_form
      }))
      
      await prisma.vocabularyWordFamily.createMany({
        data: wordFamilyData
      })
    }
    
    // Insert collocations if provided
    if (body.collocations && Array.isArray(body.collocations)) {
      const collocationData = body.collocations.map((collocation: any) => ({
        vocabularyId: vocabularyId,
        type: collocation.type,
        value: collocation.value
      }))
      
      await prisma.vocabularyCollocation.createMany({
        data: collocationData
      })
    }
    
    // Insert learning note if provided
    if (body.learningNote) {
      await prisma.vocabularyLearningNote.create({
        data: {
          vocabularyId: vocabularyId,
          note: body.learningNote
        }
      })
    }

    // Check if word is in NGSL 2800 and auto-tag it
    try {
      console.log('🔍 [POST /api/admin/vocabulary] Checking NGSL status for word:', body.word)
      const isNGSL = await isNGSLWord(body.word)
      
      if (isNGSL) {
        console.log('✅ [POST /api/admin/vocabulary] Word is in NGSL 2800, adding tag')
        
        // Get the NGSL tag ID - use the new tag name
        const ngslTag = await prisma.vocabularyTag.findUnique({
          where: {
            name: '必須単語2800'
          }
        })
        
        if (ngslTag) {
          // Insert the tag relationship
          await prisma.vocabularyTagRelation.create({
            data: {
              vocabularyId: vocabularyId,
              tagId: ngslTag.id
            }
          })
          
          console.log('✅ [POST /api/admin/vocabulary] Successfully added 必須単語2800 tag')
        }
      } else {
        console.log('ℹ️ [POST /api/admin/vocabulary] Word is not in NGSL 2800')
      }
    } catch (ngslError) {
      console.error('⚠️ [POST /api/admin/vocabulary] Error checking NGSL status:', ngslError)
      // Don't fail the request if NGSL tagging fails
    }
    
    return NextResponse.json({ id: vocabularyId, success: true }, { status: 201 })
  } catch (error: any) {
    console.error('❌ [POST /api/admin/vocabulary] Error:', error)
    return NextResponse.json({ 
      error: 'サーバーエラー',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('📝 [PUT /api/admin/vocabulary] Request body:', body)
    
    // Update the main vocabulary record using Prisma
    const updatedVocabulary = await prisma.vocabularyWord.update({
      where: {
        id: body.id
      },
      data: {
        word: body.word,
        phonetic: body.phonetic,
        cefr: body.cefr,
        primaryCategory: body.category,
        updatedAt: new Date()
      }
    })
    
    // Delete existing meanings
    await prisma.vocabularyMeaning.deleteMany({
      where: {
        vocabularyId: body.id
      }
    })
    
    // Insert updated meanings
    if (body.allMeanings && body.allMeanings.length > 0) {
      for (const [index, meaning] of body.allMeanings.entries()) {
        await prisma.vocabularyMeaning.create({
          data: {
            vocabularyId: body.id,
            partOfSpeech: meaning.part_of_speech,
            definition: meaning.definition,
            definitionJapanese: meaning.definition_ja,
            orderIndex: index,
            examples: meaning.example ? {
              create: {
                english: meaning.example,
                japanese: meaning.exampleJa
              }
            } : undefined
          }
        })
      }
    }
    
    return NextResponse.json(updatedVocabulary)
  } catch (error: any) {
    console.error('❌ [PUT /api/admin/vocabulary] Error:', error)
    return NextResponse.json({ 
      error: 'サーバーエラー',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (!id) {
      return NextResponse.json({ error: 'IDが必要です' }, { status: 400 })
    }
    
    console.log('🗑️ [DELETE /api/admin/vocabulary] Deleting word:', id)
    
    // Delete the vocabulary record using Prisma (cascade will delete related records)
    await prisma.vocabularyWord.delete({
      where: {
        id: id
      }
    })
    
    console.log('✅ [DELETE /api/admin/vocabulary] Successfully deleted word:', id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('❌ [DELETE /api/admin/vocabulary] Error:', error)
    return NextResponse.json({ 
      error: 'サーバーエラー',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 })
  }
}