// AI-powered vocabulary generation with comprehensive linguistic data
import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { isNGSLWord } from '@/lib/ngsl-data'

const DEEPL_API_KEY = 'c5dcd68d-d10c-41ae-b6f5-b079b174b2c3:fx'
const DEEPL_API_URL = 'https://api-free.deepl.com/v2/translate'

// Map dictionary API part of speech to our DB enum
function mapPartOfSpeech(pos: string): string {
  const mapping: Record<string, string> = {
    'noun': 'noun',
    'verb': 'verb',
    'adjective': 'adjective',
    'adverb': 'adverb',
    'pronoun': 'pronoun',
    'preposition': 'preposition',
    'conjunction': 'conjunction',
    'interjection': 'interjection',
    'determiner': 'determiner',
    'auxiliary': 'auxiliary_verb',
    'modal': 'modal_verb',
    'exclamation': 'interjection'
  }
  return mapping[pos.toLowerCase()] || 'noun'
}

// Determine CEFR level based on word characteristics
function determineCEFRLevel(word: string, definition: string): string {
  const wordLength = word.length
  const hasComplexStructure = /['-]/.test(word)
  const definitionLength = definition.split(' ').length
  
  if (wordLength <= 4 && definitionLength <= 10) return 'A1'
  if (wordLength <= 6 && definitionLength <= 15) return 'A2'
  if (wordLength <= 8 && definitionLength <= 20) return 'B1'
  if (wordLength <= 10 && definitionLength <= 25) return 'B2'
  if (hasComplexStructure || definitionLength <= 30) return 'C1'
  return 'C2'
}

// Determine category based on definition and part of speech
function determineCategory(definition: string, pos: string): string {
  const def = definition.toLowerCase()
  
  if (pos === 'verb' || def.includes('to ') || def.includes('action')) return 'actions'
  if (pos === 'adjective' || def.includes('quality') || def.includes('characteristic')) return 'descriptions'
  if (def.includes('person') || def.includes('people') || def.includes('human')) return 'people'
  if (def.includes('time') || def.includes('space') || def.includes('place')) return 'time_space'
  if (def.includes('emotion') || def.includes('feeling') || def.includes('mood')) return 'emotions'
  if (def.includes('nature') || def.includes('animal') || def.includes('plant')) return 'nature'
  if (def.includes('food') || def.includes('drink') || def.includes('meal')) return 'food'
  if (def.includes('home') || def.includes('house') || def.includes('family')) return 'home'
  if (def.includes('work') || def.includes('job') || def.includes('business')) return 'work'
  if (def.includes('society') || def.includes('community') || def.includes('culture')) return 'society'
  if (pos === 'noun') return 'things'
  return 'basic'
}

export async function POST(request: NextRequest) {
  try {
    const { word } = await request.json()
    
    if (!word) {
      return NextResponse.json({ error: '単語が必要です' }, { status: 400 })
    }
    
    // Create Supabase client with service role for admin operations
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
    
    // Check if word already exists
    const { data: existingWord } = await supabase
      .from('vocabulary')
      .select('id, word')
      .eq('word', word.toLowerCase())
      .single()
    
    if (existingWord) {
      return NextResponse.json({ 
        error: 'この単語は既に登録されています',
        existingId: existingWord.id 
      }, { status: 409 })
    }
    
    // Fetch from Free Dictionary API
    const dictResponse = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`)
    
    if (!dictResponse.ok) {
      return NextResponse.json({ error: '辞書APIで単語が見つかりません' }, { status: 404 })
    }
    
    const dictData = await dictResponse.json()
    const entry = dictData[0]
    
    if (!entry) {
      return NextResponse.json({ error: '単語データが取得できません' }, { status: 404 })
    }
    
    // Extract pronunciation data with US preference
    let phoneticText = ''
    let audioUrl = ''
    
    // Priority order for pronunciation
    const priorities = ['-us.mp3', '.mp3', '.ogg', '.wav']
    
    for (const priority of priorities) {
      let found = false
      for (const phon of entry.phonetics || []) {
        if (phon.text && phon.audio && phon.audio.includes(priority)) {
          phoneticText = phon.text
          audioUrl = phon.audio
          found = true
          break
        }
      }
      if (found) break
    }
    
    // Fallback to any available phonetic
    if (!phoneticText || !audioUrl) {
      for (const phon of entry.phonetics || []) {
        if (phon.text && !phoneticText) phoneticText = phon.text
        if (phon.audio && !audioUrl) audioUrl = phon.audio
        if (phoneticText && audioUrl) break
      }
    }
    
    // Get primary meaning for base word translation
    const primaryMeaning = entry.meanings?.[0]
    const primaryDefinition = primaryMeaning?.definitions?.[0]
    
    if (!primaryMeaning || !primaryDefinition) {
      return NextResponse.json({ error: '単語の意味が見つかりません' }, { status: 404 })
    }
    
    // Translate word itself to Japanese (get primary translation)
    let wordJapanese = ''
    try {
      const wordResponse = await fetch(DEEPL_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `DeepL-Auth-Key ${DEEPL_API_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          text: word,
          source_lang: 'EN',
          target_lang: 'JA'
        })
      })
      
      if (wordResponse.ok) {
        const wordData = await wordResponse.json()
        wordJapanese = wordData.translations?.[0]?.text || word
      } else {
        wordJapanese = word // Fallback to original word
      }
    } catch (error) {
      console.error('Word translation error:', error)
      wordJapanese = word
    }
    
    // Determine CEFR level and category
    const cefrLevel = determineCEFRLevel(word, primaryDefinition.definition)
    const category = determineCategory(primaryDefinition.definition, primaryMeaning.partOfSpeech || 'noun')
    
    // Insert main vocabulary entry (Migration 010 structure)
    const { data: vocabData, error: vocabError } = await supabase
      .from('vocabulary')
      .insert({
        word: word.toLowerCase(),
        word_japanese: wordJapanese,
        phonetic: phoneticText || null,
        cefr: cefrLevel,
        primary_category: category,
        is_active: true
      })
      .select()
      .single()
    
    if (vocabError) {
      console.error('Vocabulary insert error:', vocabError)
      return NextResponse.json({ 
        error: 'データベースエラー',
        details: vocabError.message 
      }, { status: 500 })
    }
    
    // Auto-assign NGSL tag if word is in the NGSL 2800 list
    if (await isNGSLWord(word)) {
      try {
        const { data: ngslTag } = await supabase
          .from('vocabulary_tags')
          .select('id')
          .eq('name', '必須単語2800')
          .single()
        
        if (ngslTag) {
          await supabase
            .from('vocabulary_tag_relations')
            .insert({
              vocabulary_id: vocabData.id,
              tag_id: ngslTag.id
            })
        }
      } catch (tagError) {
        console.error('NGSL tag assignment error:', tagError)
      }
    }
    
    // Insert meanings and examples (new structure)
    const meaningsToInsert = []
    const examplesToInsert = []
    
    for (let i = 0; i < entry.meanings.length; i++) {
      const meaningItem = entry.meanings[i]
      const partOfSpeech = mapPartOfSpeech(meaningItem.partOfSpeech || 'noun')
      
      for (let j = 0; j < (meaningItem.definitions?.length || 0); j++) {
        const def = meaningItem.definitions[j]
        
        // Translate definition and example
        let definitionJa = ''
        let exampleJa = ''
        
        try {
          // Translate definition
          const defResponse = await fetch(DEEPL_API_URL, {
            method: 'POST',
            headers: {
              'Authorization': `DeepL-Auth-Key ${DEEPL_API_KEY}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
              text: def.definition,
              source_lang: 'EN',
              target_lang: 'JA'
            })
          })
          
          if (defResponse.ok) {
            const defData = await defResponse.json()
            definitionJa = defData.translations?.[0]?.text || def.definition
          } else {
            definitionJa = def.definition
          }
          
          // Translate example if exists
          if (def.example) {
            const exResponse = await fetch(DEEPL_API_URL, {
              method: 'POST',
              headers: {
                'Authorization': `DeepL-Auth-Key ${DEEPL_API_KEY}`,
                'Content-Type': 'application/x-www-form-urlencoded',
              },
              body: new URLSearchParams({
                text: def.example,
                source_lang: 'EN',
                target_lang: 'JA'
              })
            })
            
            if (exResponse.ok) {
              const exData = await exResponse.json()
              exampleJa = exData.translations?.[0]?.text || def.example
            } else {
              exampleJa = def.example
            }
          }
        } catch (error) {
          console.error('Translation error:', error)
          definitionJa = def.definition
          exampleJa = def.example || ''
        }
        
        // Add meaning
        meaningsToInsert.push({
          vocabulary_id: vocabData.id,
          part_of_speech: partOfSpeech,
          definition: def.definition,
          definition_japanese: definitionJa,
          order_index: i * 100 + j
        })
        
        // Store example for later insertion (needs meaning_id)
        if (def.example) {
          examplesToInsert.push({
            english: def.example,
            japanese: exampleJa,
            orderIndex: i * 100 + j // Temporary, to match with meaning
          })
        }
      }
    }
    
    // Insert meanings
    if (meaningsToInsert.length > 0) {
      const { data: meaningsData, error: meaningsError } = await supabase
        .from('vocabulary_meanings')
        .insert(meaningsToInsert)
        .select()
      
      if (meaningsError) {
        console.error('Meanings insert error:', meaningsError)
      } else if (meaningsData && examplesToInsert.length > 0) {
        // Insert examples for each meaning
        const examplesWithMeaningId = []
        for (let i = 0; i < meaningsData.length; i++) {
          const meaning = meaningsData[i]
          const example = examplesToInsert.find(ex => ex.orderIndex === meaning.order_index)
          if (example) {
            examplesWithMeaningId.push({
              meaning_id: meaning.id,
              english: example.english,
              japanese: example.japanese
            })
          }
        }
        
        if (examplesWithMeaningId.length > 0) {
          await supabase
            .from('vocabulary_examples')
            .insert(examplesWithMeaningId)
        }
      }
    }
    
    // Add audio information if available
    if (audioUrl) {
      await supabase
        .from('vocabulary_audio')
        .insert({
          vocabulary_id: vocabData.id,
          accent: 'us', // Default to US for dictionary API
          url: audioUrl
        })
    }
    
    // Fetch complete data with relations for response
    const { data: completeData } = await supabase
      .from('vocabulary')
      .select(`
        *,
        vocabulary_meanings (
          *,
          vocabulary_examples (*)
        ),
        vocabulary_audio (*),
        vocabulary_tag_relations (
          vocabulary_tags (*)
        )
      `)
      .eq('id', vocabData.id)
      .single()
    
    return NextResponse.json({
      success: true,
      word: completeData || vocabData,
      isNGSL: await isNGSLWord(word),
      message: `単語「${word}」を正常に生成・保存しました`
    })
    
  } catch (error) {
    console.error('Error generating word:', error)
    return NextResponse.json({ 
      error: 'サーバーエラー',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}