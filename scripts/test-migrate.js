/**
 * Test Phrase Migration with sample data
 */

const fs = require('fs')
const path = require('path')

function testMigration() {
  console.log('🧪 Testing phrase migration setup...')

  // Check if phrases file exists
  const phrasesPath = path.join(process.cwd(), 'phrases-365-complete.json')
  if (!fs.existsSync(phrasesPath)) {
    console.error('❌ phrases-365-complete.json not found')
    return false
  }

  // Load and validate data
  try {
    const phrasesData = JSON.parse(fs.readFileSync(phrasesPath, 'utf-8'))
    
    console.log(`✅ Phrases data loaded: ${phrasesData.phrases.length} phrases`)
    
    // Show sample data structure
    const samplePhrase = phrasesData.phrases[0]
    console.log('📄 Sample phrase structure:')
    console.log(JSON.stringify(samplePhrase, null, 2))
    
    // Validate required fields
    const requiredFields = ['id', 'dayIndex', 'text', 'japanese', 'category', 'difficulty', 'level', 'voice']
    const missingFields = requiredFields.filter(field => !samplePhrase[field] && samplePhrase[field] !== 0)
    
    if (missingFields.length > 0) {
      console.error('❌ Missing required fields:', missingFields)
      return false
    }
    
    console.log('✅ All required fields present')
    
    // Check environment variables
    console.log('\n🔧 Environment check:')
    console.log('NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅ Set' : '❌ Missing')
    console.log('SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '✅ Set' : '❌ Missing')
    
    return true
    
  } catch (error) {
    console.error('❌ Error parsing phrases data:', error.message)
    return false
  }
}

// Run test
testMigration()