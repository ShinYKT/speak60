// Public vocabulary API for /vocabulary page
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Create Supabase client for server-side use
function createSupabaseServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase configuration')
  }
  
  // For server-side: Docker containers should use host.docker.internal
  // Check if we're running in Docker by checking for /.dockerenv file
  const fs = require('fs')
  const isDocker = fs.existsSync('/.dockerenv')
  
  const serverUrl = supabaseUrl.includes('host.docker.internal') 
    ? (isDocker 
       ? supabaseUrl  // Keep host.docker.internal in Docker
       : supabaseUrl.replace('host.docker.internal', '127.0.0.1')) // Convert for local dev
    : supabaseUrl
  
  return createClient(serverUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

export async function GET(request: NextRequest) {
  try {
    console.log('📡 [GET /api/vocabulary] Starting request')
    
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const tag = searchParams.get('tag') || ''
    
    const supabase = createSupabaseServerClient()
    console.log('✅ Supabase client created')
    
    // Build query
    let query = supabase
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
        vocabulary_meanings!inner (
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
    
    // Apply filters
    if (search) {
      query = query.or(`word.ilike.%${search}%,word_japanese.ilike.%${search}%`)
    }
    
    if (category) {
      query = query.eq('primary_category', category)
    }
    
    if (tag) {
      // Filter by tag through join
      query = query.eq('vocabulary_tag_relations.vocabulary_tags.name', tag)
    }
    
    // Apply pagination
    const offset = (page - 1) * limit
    query = query.range(offset, offset + limit - 1)
    
    // Apply ordering
    query = query.order('created_at', { ascending: false })
    
    const { data, error } = await query
    
    if (error) {
      console.error('❌ [GET /api/vocabulary] Database error:', error)
      return NextResponse.json({ 
        error: 'データベースエラー',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }, { status: 500 })
    }
    
    console.log('✅ [GET /api/vocabulary] Successfully fetched', data.length, 'records')
    
    // Transform the data to match the expected format
    const transformedData = data.map(word => {
      const sortedMeanings = word.vocabulary_meanings?.sort((a: any, b: any) => 
        (a.order_index || 0) - (b.order_index || 0)
      ) || []
      
      const primaryMeaning = sortedMeanings[0]
      const primaryExample = primaryMeaning?.vocabulary_examples
      
      return {
        id: word.id,
        word: word.word,
        wordJapanese: word.word_japanese,
        phonetic: word.phonetic,
        cefr: word.cefr,
        category: word.primary_category,
        
        // Primary meaning for card display
        partOfSpeech: primaryMeaning?.part_of_speech || 'noun',
        definition: primaryMeaning?.definition || '',
        definitionJa: primaryMeaning?.definition_japanese || '',
        example: primaryExample?.english || '',
        exampleJa: primaryExample?.japanese || '',
        
        // Full data for modal
        allMeanings: sortedMeanings.map((meaning: any) => ({
          id: meaning.id,
          part_of_speech: meaning.part_of_speech,
          definition: meaning.definition,
          definition_japanese: meaning.definition_japanese,
          order_index: meaning.order_index,
          example: meaning.vocabulary_examples ? {
            id: meaning.vocabulary_examples.id,
            english: meaning.vocabulary_examples.english,
            japanese: meaning.vocabulary_examples.japanese
          } : null
        })),
        
        // Additional data
        wordFamily: word.vocabulary_word_family || [],
        collocations: word.vocabulary_collocations || [],
        audio: word.vocabulary_audio || [],
        learningNote: word.vocabulary_learning_notes?.[0]?.note || null,
        tags: word.vocabulary_tag_relations?.map((tr: any) => tr.vocabulary_tags) || [],
        
        // Metadata
        created_at: word.created_at
      }
    })
    
    // Get total count for pagination (separate query for performance)
    const { count, error: countError } = await supabase
      .from('vocabulary')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)
    
    if (countError) {
      console.error('⚠️ [GET /api/vocabulary] Error getting count:', countError)
    }
    
    const response = {
      data: transformedData,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
        hasMore: count ? offset + limit < count : false
      },
      filters: {
        search,
        category,
        tag
      }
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