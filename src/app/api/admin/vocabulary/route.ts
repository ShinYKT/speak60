// Admin vocabulary management API - Unified Supabase Client version
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { isNGSLWord } from '@/lib/ngsl-data'

// Create Supabase client with consistent configuration
function createSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase configuration')
  }
  
  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

export async function GET() {
  try {
    console.log('📡 [GET /api/admin/vocabulary] Starting request')
    
    const supabase = createSupabaseClient()
    console.log('✅ Supabase client created')
    
    // Query new relational schema
    const { data, error } = await supabase
      .from('vocabulary')
      .select(`
        id,
        word,
        word_japanese,
        phonetic,
        cefr,
        primary_category,
        is_active,
        created_at,
        updated_at,
        vocabulary_meanings (
          id,
          part_of_speech,
          definition,
          definition_japanese,
          order_index,
          vocabulary_examples (
            id,
            english,
            japanese
          )
        ),
        vocabulary_word_family (
          id,
          relation_type,
          word_form
        ),
        vocabulary_collocations (
          id,
          type,
          value
        ),
        vocabulary_audio (
          id,
          accent,
          url
        ),
        vocabulary_learning_notes (
          id,
          note
        ),
        vocabulary_tag_relations (
          vocabulary_tags (
            id,
            name,
            description,
            color,
            is_system
          )
        )
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('❌ [GET /api/admin/vocabulary] Database error:', error)
      return NextResponse.json({ 
        error: 'データベースエラー',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }, { status: 500 })
    }
    
    console.log('✅ [GET /api/admin/vocabulary] Successfully fetched', data.length, 'records')
    
    // Transform the data to match the expected format
    const transformedData = data.map(word => {
      const sortedMeanings = word.vocabulary_meanings?.sort((a: any, b: any) => 
        (a.order_index || 0) - (b.order_index || 0)
      ) || []
      
      const primaryMeaning = sortedMeanings[0]
      const primaryExample = primaryMeaning?.vocabulary_examples?.[0]
      
      return {
        id: word.id,
        word: word.word,
        wordJapanese: word.word_japanese,
        phonetic: word.phonetic,
        cefr: word.cefr,
        category: word.primary_category,
        
        // Legacy fields for backward compatibility
        partOfSpeech: primaryMeaning?.part_of_speech || 'noun',
        definition: primaryMeaning?.definition || '',
        definitionJa: primaryMeaning?.definition_japanese || '',
        example: primaryExample?.english || '',
        exampleJa: primaryExample?.japanese || '',
        
        // New multi-meaning support
        allMeanings: sortedMeanings.map((meaning: any) => ({
          id: meaning.id,
          part_of_speech: meaning.part_of_speech,
          definition: meaning.definition,
          definition_japanese: meaning.definition_japanese,
          order_index: meaning.order_index,
          example: meaning.vocabulary_examples?.[0] || null
        })),
        
        // Word family
        wordFamily: word.vocabulary_word_family || [],
        
        // Collocations
        collocations: word.vocabulary_collocations || [],
        
        // Audio
        audio: word.vocabulary_audio || [],
        
        // Learning notes
        learningNote: word.vocabulary_learning_notes?.[0]?.note || null,
        
        // Tags
        tags: word.vocabulary_tag_relations?.map((tr: any) => tr.vocabulary_tags) || [],
        
        // Metadata for compatibility
        is_active: word.is_active,
        created_at: word.created_at,
        updated_at: word.updated_at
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
    
    const supabase = createSupabaseClient()
    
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
    
    // Insert the main vocabulary record
    const { data: vocabularyData, error: vocabularyError } = await supabase
      .from('vocabulary')
      .insert({
        word: body.word,
        word_japanese: body.wordJapanese || body.word,
        phonetic: body.phonetic,
        cefr: mapDifficultyToCEFR(body.difficulty || body.cefr),
        primary_category: mapCategoryToEnum(body.category)
      })
      .select('id')
      .single()
    
    if (vocabularyError) {
      console.error('❌ [POST /api/admin/vocabulary] Error inserting vocabulary:', vocabularyError)
      return NextResponse.json({ error: 'データベースエラー' }, { status: 500 })
    }
    
    const vocabularyId = vocabularyData.id
    
    // Insert meanings and examples
    if (body.allMeanings && Array.isArray(body.allMeanings)) {
      for (const [index, meaning] of body.allMeanings.entries()) {
        // Insert meaning
        const { data: meaningData, error: meaningError } = await supabase
          .from('vocabulary_meanings')
          .insert({
            vocabulary_id: vocabularyId,
            part_of_speech: meaning.part_of_speech,
            definition: meaning.definition,
            definition_japanese: meaning.definition_japanese,
            order_index: index
          })
          .select('id')
          .single()
        
        if (meaningError) {
          console.error('❌ [POST /api/admin/vocabulary] Error inserting meaning:', meaningError)
          continue
        }
        
        // Insert example for this meaning
        if (meaning.example) {
          const { error: exampleError } = await supabase
            .from('vocabulary_examples')
            .insert({
              meaning_id: meaningData.id,
              english: meaning.example.english,
              japanese: meaning.example.japanese
            })
          
          if (exampleError) {
            console.error('❌ [POST /api/admin/vocabulary] Error inserting example:', exampleError)
          }
        }
      }
    } else {
      // Handle legacy single meaning format
      const { data: meaningData, error: meaningError } = await supabase
        .from('vocabulary_meanings')
        .insert({
          vocabulary_id: vocabularyId,
          part_of_speech: body.partOfSpeech || 'noun',
          definition: body.definition || '',
          definition_japanese: body.definitionJa || '',
          order_index: 0
        })
        .select('id')
        .single()
      
      if (!meaningError && (body.example || body.exampleJa)) {
        await supabase
          .from('vocabulary_examples')
          .insert({
            meaning_id: meaningData.id,
            english: body.example || '',
            japanese: body.exampleJa || ''
          })
      }
    }
    
    // Insert word family if provided
    if (body.wordFamily && Array.isArray(body.wordFamily)) {
      const wordFamilyData = body.wordFamily.map((family: any) => ({
        vocabulary_id: vocabularyId,
        relation_type: family.relation_type,
        word_form: family.word_form
      }))
      
      const { error: familyError } = await supabase
        .from('vocabulary_word_family')
        .insert(wordFamilyData)
      
      if (familyError) {
        console.error('⚠️ [POST /api/admin/vocabulary] Error inserting word family:', familyError)
      }
    }
    
    // Insert collocations if provided
    if (body.collocations && Array.isArray(body.collocations)) {
      const collocationData = body.collocations.map((collocation: any) => ({
        vocabulary_id: vocabularyId,
        type: collocation.type,
        value: collocation.value
      }))
      
      const { error: collocationError } = await supabase
        .from('vocabulary_collocations')
        .insert(collocationData)
      
      if (collocationError) {
        console.error('⚠️ [POST /api/admin/vocabulary] Error inserting collocations:', collocationError)
      }
    }
    
    // Insert learning note if provided
    if (body.learningNote) {
      const { error: noteError } = await supabase
        .from('vocabulary_learning_notes')
        .insert({
          vocabulary_id: vocabularyId,
          note: body.learningNote
        })
      
      if (noteError) {
        console.error('⚠️ [POST /api/admin/vocabulary] Error inserting learning note:', noteError)
      }
    }

    // Check if word is in NGSL 2800 and auto-tag it
    try {
      console.log('🔍 [POST /api/admin/vocabulary] Checking NGSL status for word:', body.word)
      const isNGSL = await isNGSLWord(body.word)
      
      if (isNGSL) {
        console.log('✅ [POST /api/admin/vocabulary] Word is in NGSL 2800, adding tag')
        
        // Get the NGSL tag ID - use the new tag name
        const { data: ngslTag, error: tagError } = await supabase
          .from('vocabulary_tags')
          .select('id')
          .eq('name', '必須単語2800')
          .single()
        
        if (tagError) {
          console.error('⚠️ [POST /api/admin/vocabulary] Error finding NGSL tag:', tagError)
        } else if (ngslTag) {
          // Insert the tag relationship
          const { error: tagRelationError } = await supabase
            .from('vocabulary_tag_relations')
            .insert({
              vocabulary_id: vocabularyId,
              tag_id: ngslTag.id
            })
          
          if (tagRelationError) {
            console.error('⚠️ [POST /api/admin/vocabulary] Error adding NGSL tag:', tagRelationError)
          } else {
            console.log('✅ [POST /api/admin/vocabulary] Successfully added 必須単語2800 tag')
          }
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
    
    const supabase = createSupabaseClient()
    
    // Update the main vocabulary record
    const { data, error } = await supabase
      .from('vocabulary')
      .update({
        word: body.word,
        phonetic: body.phonetic,
        audio_url: body.audioUrl,
        category: body.category,
        difficulty: body.difficulty,
        syllable_count: body.syllableCount,
        synonyms: body.synonyms,
        antonyms: body.antonyms,
        metadata: body.metadata
      })
      .eq('id', body.id)
      .select()
      .single()
    
    if (error) {
      console.error('❌ [PUT /api/admin/vocabulary] Error updating vocabulary:', error)
      return NextResponse.json({ error: 'データベースエラー' }, { status: 500 })
    }
    
    // Delete existing meanings
    const { error: deleteError } = await supabase
      .from('vocabulary_meanings')
      .delete()
      .eq('vocabulary_id', body.id)
    
    if (deleteError) {
      console.error('❌ [PUT /api/admin/vocabulary] Error deleting old meanings:', deleteError)
      return NextResponse.json({ error: 'データベースエラー' }, { status: 500 })
    }
    
    // Insert updated meanings
    if (body.allMeanings && body.allMeanings.length > 0) {
      const meanings = body.allMeanings.map((meaning: any, index: number) => ({
        vocabulary_id: body.id,
        part_of_speech: meaning.part_of_speech,
        definition: meaning.definition,
        definition_ja: meaning.definition_ja,
        example: meaning.example,
        example_ja: meaning.example_ja,
        order_index: index
      }))
      
      const { error: insertError } = await supabase
        .from('vocabulary_meanings')
        .insert(meanings)
      
      if (insertError) {
        console.error('❌ [PUT /api/admin/vocabulary] Error inserting new meanings:', insertError)
        return NextResponse.json({ error: 'データベースエラー' }, { status: 500 })
      }
    }
    
    return NextResponse.json(data)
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
    
    const supabase = createSupabaseClient()
    
    // Delete the vocabulary record (cascade will delete related records)
    const { error } = await supabase
      .from('vocabulary')
      .delete()
      .eq('id', id)
    
    if (error) {
      console.error('❌ [DELETE /api/admin/vocabulary] Error deleting vocabulary:', error)
      return NextResponse.json({ error: 'データベースエラー' }, { status: 500 })
    }
    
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