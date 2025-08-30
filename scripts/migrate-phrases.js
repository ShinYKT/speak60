/**
 * Phrase Data Migration Script
 * Migrate 365 phrases from JSON to Supabase database
 */

const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')

// Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables')
  console.log('Required:')
  console.log('- NEXT_PUBLIC_SUPABASE_URL')
  console.log('- SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function migratePhrases() {
  console.log('🚀 Starting phrase migration...')

  try {
    // Load phrases data
    const phrasesPath = path.join(process.cwd(), 'phrases-365-complete.json')
    
    if (!fs.existsSync(phrasesPath)) {
      throw new Error(`Phrases file not found: ${phrasesPath}`)
    }

    console.log('📄 Loading phrases data...')
    const phrasesData = JSON.parse(fs.readFileSync(phrasesPath, 'utf-8'))
    
    const phrases = phrasesData.phrases
    console.log(`📊 Found ${phrases.length} phrases to migrate`)

    // Clear existing phrases (optional - for fresh migration)
    console.log('🗑️  Clearing existing phrases...')
    const { error: deleteError } = await supabase
      .from('phrases')
      .delete()
      .neq('id', 'dummy') // Delete all

    if (deleteError) {
      console.warn('⚠️  Error clearing existing phrases:', deleteError.message)
    }

    // Batch insert phrases
    console.log('📝 Inserting phrases in batches...')
    const batchSize = 50
    const batches = []
    
    for (let i = 0; i < phrases.length; i += batchSize) {
      batches.push(phrases.slice(i, i + batchSize))
    }

    let totalInserted = 0
    
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i]
      console.log(`📦 Processing batch ${i + 1}/${batches.length} (${batch.length} phrases)`)
      
      // Transform phrases for database
      const dbPhrases = batch.map(phrase => ({
        id: phrase.id,
        day_index: phrase.dayIndex,
        text: phrase.text,
        japanese: phrase.japanese,
        pronunciation: phrase.pronunciation || null,
        tips: phrase.tips || null,
        category: phrase.category,
        difficulty: phrase.difficulty,
        level: phrase.level,
        theme: phrase.theme || null,
        voice: phrase.voice,
        word_count: phrase.text.split(' ').length,
        estimated_duration: estimateDuration(phrase.text),
        is_active: true
      }))

      const { error: insertError, count } = await supabase
        .from('phrases')
        .insert(dbPhrases)

      if (insertError) {
        console.error(`❌ Error inserting batch ${i + 1}:`, insertError.message)
        
        // Try inserting individually to identify problematic records
        for (const dbPhrase of dbPhrases) {
          const { error: individualError } = await supabase
            .from('phrases')
            .insert(dbPhrase)
          
          if (individualError) {
            console.error(`❌ Failed to insert phrase ${dbPhrase.id}: ${individualError.message}`)
          } else {
            totalInserted++
          }
        }
      } else {
        totalInserted += batch.length
        console.log(`✅ Batch ${i + 1} completed (${batch.length} phrases)`)
      }

      // Small delay between batches
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    console.log(`🎉 Migration completed! ${totalInserted}/${phrases.length} phrases inserted`)

    // Verify migration
    console.log('🔍 Verifying migration...')
    const { count: verifyCount, error: verifyError } = await supabase
      .from('phrases')
      .select('*', { count: 'exact', head: true })

    if (verifyError) {
      console.error('❌ Error verifying migration:', verifyError.message)
    } else {
      console.log(`✅ Verification complete: ${verifyCount} phrases in database`)
    }

    // Show statistics
    await showStatistics()

  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    process.exit(1)
  }
}

function estimateDuration(text) {
  // Rough estimate: average speaking rate is 150-160 words per minute
  // Plus some buffer for learning context
  const words = text.split(' ').length
  const baseSeconds = (words / 150) * 60 // 150 WPM
  const learningBuffer = Math.max(2, words * 0.3) // 0.3 seconds per word minimum
  return Math.round((baseSeconds + learningBuffer) * 10) / 10 // Round to 1 decimal
}

async function showStatistics() {
  console.log('\n📊 Migration Statistics:')
  
  try {
    // Count by level
    const { data: levelStats } = await supabase
      .from('phrases')
      .select('level')
      .then(({ data }) => {
        const stats = data?.reduce((acc, phrase) => {
          acc[phrase.level] = (acc[phrase.level] || 0) + 1
          return acc
        }, {})
        return { data: stats }
      })

    if (levelStats) {
      console.log('By Level:')
      Object.entries(levelStats).forEach(([level, count]) => {
        console.log(`  ${level}: ${count}`)
      })
    }

    // Count by category (top 10)
    const { data: categoryData } = await supabase
      .from('phrases')
      .select('category')

    if (categoryData) {
      const categoryStats = categoryData.reduce((acc, phrase) => {
        acc[phrase.category] = (acc[phrase.category] || 0) + 1
        return acc
      }, {})

      const topCategories = Object.entries(categoryStats)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 10)

      console.log('\nTop 10 Categories:')
      topCategories.forEach(([category, count]) => {
        console.log(`  ${category}: ${count}`)
      })
    }

  } catch (error) {
    console.error('Error generating statistics:', error.message)
  }
}

// Run migration
if (require.main === module) {
  migratePhrases()
    .then(() => {
      console.log('✅ Migration script completed')
      process.exit(0)
    })
    .catch(error => {
      console.error('❌ Migration script failed:', error)
      process.exit(1)
    })
}

module.exports = { migratePhrases }