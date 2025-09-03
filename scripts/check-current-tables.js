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

async function checkCurrentTables() {
  try {
    console.log('🔍 Checking current database tables...');
    
    // Try to query each expected table to see what exists
    const expectedTables = [
      'vocabulary',
      'vocabulary_meanings', 
      'vocabulary_examples',
      'vocabulary_word_family',
      'vocabulary_collocations',
      'vocabulary_audio',
      'vocabulary_learning_notes',
      'vocabulary_tags',
      'vocabulary_tag_relations'
    ];
    
    console.log('📋 Table Status:');
    console.log('┌─' + '─'.repeat(30) + '┬─' + '─'.repeat(15) + '┐');
    console.log('│ ' + 'Table Name'.padEnd(29) + '│ ' + 'Status'.padEnd(14) + '│');
    console.log('├─' + '─'.repeat(30) + '┼─' + '─'.repeat(15) + '┤');
    
    let existingTables = [];
    let newTables = [];
    
    for (const tableName of expectedTables) {
      try {
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(0);
          
        if (error) {
          console.log('│ ' + tableName.padEnd(29) + '│ ' + '❌ NOT EXISTS'.padEnd(14) + '│');
          newTables.push(tableName);
        } else {
          console.log('│ ' + tableName.padEnd(29) + '│ ' + '✅ EXISTS'.padEnd(14) + '│');
          existingTables.push(tableName);
        }
      } catch (err) {
        console.log('│ ' + tableName.padEnd(29) + '│ ' + '❌ ERROR'.padEnd(14) + '│');
        newTables.push(tableName);
      }
    }
    
    console.log('└─' + '─'.repeat(30) + '┴─' + '─'.repeat(15) + '┘');
    
    console.log(`\n📊 Summary:`);
    console.log(`✅ Existing tables: ${existingTables.length}/${expectedTables.length}`);
    console.log(`❌ Missing tables: ${newTables.length}/${expectedTables.length}`);
    
    if (existingTables.length > 0) {
      console.log('\n📄 Existing tables:');
      existingTables.forEach(table => console.log(`   - ${table}`));
    }
    
    if (newTables.length > 0) {
      console.log('\n🆕 Missing tables (need migration):');
      newTables.forEach(table => console.log(`   - ${table}`));
    }
    
    // Check if we have old tables that need cleanup
    const oldTables = ['vocabulary_word_tags', 'vocabulary_meanings'];
    console.log('\n🧹 Checking for old tables to cleanup:');
    
    for (const tableName of oldTables) {
      try {
        const { data, error } = await supabase
          .from(tableName)
          .select('count')
          .limit(0);
          
        if (!error) {
          console.log(`   ⚠️  Old table exists: ${tableName} (may need cleanup)`);
        }
      } catch (err) {
        // Table doesn't exist, which is good
      }
    }
    
    if (newTables.length === 0) {
      console.log('\n🎉 All required tables exist! Ready for data insertion.');
      return true;
    } else {
      console.log('\n⚠️  Migration required before data insertion.');
      console.log('💡 Please apply the migration manually or use Supabase dashboard.');
      return false;
    }
    
  } catch (error) {
    console.error('💥 Error checking tables:', error.message);
    return false;
  }
}

// Run the check
checkCurrentTables().then(ready => {
  if (ready) {
    console.log('\n✨ Database is ready for vocabulary insertion test!');
  } else {
    console.log('\n🔧 Migration needed before proceeding.');
  }
}).catch(console.error);