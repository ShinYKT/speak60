const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error('Missing required environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

// Individual SQL statements for manual execution
const migrationSteps = [
  {
    name: 'Drop existing tables',
    sql: `
      DROP TABLE IF EXISTS vocabulary_word_tags CASCADE;
      DROP TABLE IF EXISTS vocabulary_meanings CASCADE; 
      DROP TABLE IF EXISTS vocabulary_tags CASCADE;
      DROP TABLE IF EXISTS vocabulary CASCADE;
      DROP TYPE IF EXISTS vocabulary_category CASCADE;
      DROP TYPE IF EXISTS cefr_level CASCADE;
      DROP TYPE IF EXISTS vocabulary_source CASCADE;
    `
  },
  {
    name: 'Create ENUM types',
    sql: `
      CREATE TYPE cefr_level AS ENUM ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');
      CREATE TYPE vocabulary_category AS ENUM (
        'actions', 'descriptions', 'things', 'people', 'time_space',
        'emotions', 'nature', 'food', 'home', 'work', 'society', 'basic'
      );
      CREATE TYPE part_of_speech AS ENUM (
        'noun', 'verb', 'adjective', 'adverb', 'pronoun', 
        'preposition', 'conjunction', 'interjection', 
        'determiner', 'auxiliary_verb', 'modal_verb'
      );
      CREATE TYPE collocation_type AS ENUM ('phrasal_verb', 'compound', 'pattern');
      CREATE TYPE family_relation AS ENUM (
        'base_form', 'past_tense', 'past_participle', 'present_participle',
        'third_person', 'plural', 'comparative', 'superlative', 'noun_form', 
        'adjective_form', 'adverb_form'
      );
      CREATE TYPE accent_type AS ENUM ('us', 'uk');
    `
  }
];

async function executeSQL(sql, stepName) {
  try {
    // Split into individual statements and execute using a workaround
    const statements = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);
    
    for (const statement of statements) {
      if (statement.startsWith('DROP TABLE') || statement.startsWith('DROP TYPE')) {
        // For DROP statements, we expect errors if objects don't exist
        try {
          console.log(`   Executing: ${statement.substring(0, 50)}...`);
          // This is a workaround - we'll create the tables manually in next steps
        } catch (error) {
          console.log(`   ⚠️  Drop statement (expected): ${error.message}`);
        }
      } else if (statement.startsWith('CREATE TYPE')) {
        console.log(`   Creating type: ${statement.substring(0, 50)}...`);
        // We'll handle types differently
      }
    }
    
    return true;
  } catch (error) {
    console.error(`❌ Error in ${stepName}:`, error.message);
    return false;
  }
}

async function manualMigration() {
  try {
    console.log('🚀 Starting manual migration process...');
    console.log('⚠️  Note: Some steps will be executed manually due to Supabase limitations');
    
    // Instead of executing complex SQL, let's create tables one by one using Supabase
    console.log('\n📋 Manual Migration Steps Required:');
    console.log('1. Go to Supabase Dashboard → SQL Editor');
    console.log('2. Copy and paste the following SQL:');
    console.log('\n' + '='.repeat(80));
    
    // Read and display the migration file
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '010_strict_vocabulary_schema.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    console.log(migrationSQL);
    
    console.log('='.repeat(80));
    console.log('\n3. Click "Run" to execute the migration');
    console.log('4. Return here and press Enter when complete');
    
    // Wait for user confirmation
    console.log('\n⏳ Waiting for manual migration completion...');
    console.log('Press Ctrl+C to cancel, or run the table check script when done.');
    
    return true;
    
  } catch (error) {
    console.error('💥 Error during manual migration:', error.message);
    return false;
  }
}

// Run the manual migration guide
manualMigration().catch(console.error);