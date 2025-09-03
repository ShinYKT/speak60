// Admin vocabulary management API - Direct REST version
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  try {
    // Environment variables validation
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    
    if (!supabaseUrl || !supabaseKey) {
      console.error('❌ Missing Supabase configuration')
      console.error('URL:', !!supabaseUrl, 'Key:', !!supabaseKey)
      return NextResponse.json({ error: '設定エラー' }, { status: 500 })
    }
    
    console.log('📡 [GET /api/admin/vocabulary] Starting request')
    console.log('🔧 Supabase URL:', supabaseUrl)
    console.log('🗝️ Service Role Key exists:', !!supabaseKey)
    
    // Direct REST API call to local Supabase
    console.log('🔍 Making direct REST API call...')
    
    // Explicitly specify columns that exist in the vocabulary table
    const selectColumns = [
      'id',
      'word',
      'phonetic',
      'audio_url',
      'category',
      'difficulty',
      'frequency_rank',
      'syllable_count',
      'word_length',
      'source',
      'is_active',
      'created_at',
      'updated_at',
      'metadata',
      'synonyms',
      'antonyms'
    ].join(',')
    
    const response = await fetch(`${supabaseUrl}/rest/v1/vocabulary?select=${selectColumns},vocabulary_meanings(*),vocabulary_word_tags(vocabulary_tags(*))&order=created_at.desc`, {
      method: 'GET',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      console.error('❌ REST API call failed:', response.status, response.statusText)
      const errorText = await response.text()
      console.error('❌ Error response:', errorText)
      return NextResponse.json({ 
        error: 'データベースエラー',
        details: `HTTP ${response.status}: ${response.statusText}`
      }, { status: 500 })
    }

    const data = await response.json()
    console.log('✅ REST API call successful, got', data.length, 'records')

    // Transform the data to match the expected format
    const transformedData = data.map(word => {
      // Sort meanings by order_index
      const sortedMeanings = word.vocabulary_meanings?.sort((a: any, b: any) => 
        (a.order_index || 0) - (b.order_index || 0)
      ) || []

      // Get primary meaning (first one)
      const primaryMeaning = sortedMeanings[0]

      return {
        ...word,
        // Legacy fields for backward compatibility
        partOfSpeech: primaryMeaning?.part_of_speech || 'noun',
        definition: primaryMeaning?.definition || '',
        definitionJa: primaryMeaning?.definition_ja || '',
        example: primaryMeaning?.example || '',
        exampleJa: primaryMeaning?.example_ja || '',
        
        // New multi-meaning support
        allMeanings: sortedMeanings,
        
        // Tags
        tags: word.vocabulary_word_tags?.map((wt: any) => wt.vocabulary_tags) || []
      }
    })

    return NextResponse.json(transformedData)
  } catch (error) {
    console.error('Error in vocabulary GET:', error)
    return NextResponse.json({ error: 'サーバーエラー' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('📝 [POST /api/admin/vocabulary] Request body:', body)
    
    // Environment variables validation
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    
    if (!supabaseUrl || !supabaseKey) {
      console.error('❌ Missing Supabase configuration for POST')
      return NextResponse.json({ error: '設定エラー' }, { status: 500 })
    }
    
    // Create Supabase client for API routes
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    // Map old difficulty levels to CEFR levels
    const mapDifficultyToCEFR = (difficulty: string): string => {
      const mappings: Record<string, string> = {
        'easy': 'A1',
        'basic': 'A1',
        'medium': 'B1',
        'intermediate': 'B2',
        'hard': 'C1',
        'advanced': 'C2'
      }
      return mappings[difficulty] || 'B1' // Default to B1 if unknown
    }

    // Insert the main vocabulary record (clean schema - no duplicated fields)
    const { data: vocabularyData, error: vocabularyError } = await supabase
      .from('vocabulary')
      .insert({
        word: body.word,
        phonetic: body.phonetic,
        audio_url: body.audioUrl,
        category: body.category,
        difficulty: mapDifficultyToCEFR(body.difficulty),
        syllable_count: body.syllableCount || 1,
        source: 'generated',
        synonyms: body.synonyms || [],
        antonyms: body.antonyms || [],
        metadata: body.metadata || {}
      })
      .select()
      .single()

    if (vocabularyError) {
      console.error('Error inserting vocabulary:', vocabularyError)
      return NextResponse.json({ error: 'データベースエラー' }, { status: 500 })
    }

    // Insert primary meaning first
    const primaryMeaning = {
      vocabulary_id: vocabularyData.id,
      part_of_speech: body.partOfSpeech,
      definition: body.definition,
      definition_ja: body.definitionJa,
      example: body.example,
      example_ja: body.exampleJa,
      order_index: 0
    }

    const { error: primaryError } = await supabase
      .from('vocabulary_meanings')
      .insert([primaryMeaning])

    if (primaryError) {
      console.error('Error inserting primary meaning:', primaryError)
      return NextResponse.json({ error: 'データベースエラー' }, { status: 500 })
    }

    // Insert additional meanings if they exist
    if (body.allMeanings && Array.isArray(body.allMeanings) && body.allMeanings.length > 0) {
      const additionalMeanings = body.allMeanings.flatMap((meaning: any, meaningIndex: number) =>
        meaning.definitions.map((def: any, defIndex: number) => ({
          vocabulary_id: vocabularyData.id,
          part_of_speech: meaning.partOfSpeech,
          definition: def.definition,
          definition_ja: def.definitionJa,
          example: def.example,
          example_ja: def.exampleJa,
          order_index: (meaningIndex + 1) * 10 + defIndex
        }))
      )

      const { error: meaningsError } = await supabase
        .from('vocabulary_meanings')
        .insert(additionalMeanings)

      if (meaningsError) {
        console.error('Error inserting additional meanings:', meaningsError)
        // Don't fail the request, just log the error
      }
    }

    return NextResponse.json(vocabularyData, { status: 201 })
  } catch (error) {
    console.error('Error in vocabulary POST:', error)
    return NextResponse.json({ error: 'サーバーエラー' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    const cookieStore = cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
        },
      }
    )

    const { data, error } = await supabase
      .from('vocabulary')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating vocabulary:', error)
      return NextResponse.json({ error: 'データベースエラー' }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error in vocabulary PUT:', error)
    return NextResponse.json({ error: 'サーバーエラー' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'IDが必要です' }, { status: 400 })
    }

    const cookieStore = cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
        },
      }
    )

    const { error } = await supabase
      .from('vocabulary')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting vocabulary:', error)
      return NextResponse.json({ error: 'データベースエラー' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in vocabulary DELETE:', error)
    return NextResponse.json({ error: 'サーバーエラー' }, { status: 500 })
  }
}