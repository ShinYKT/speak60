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

async function checkTablesWithSQL() {
  try {
    console.log('🔍 Checking tables using SQL queries...');
    
    // Query PostgreSQL system tables directly
    const { data, error } = await supabase.rpc('exec_sql', {
      sql: `
        SELECT table_name, table_type
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name LIKE 'vocabulary%'
        ORDER BY table_name;
      `
    });
    
    if (error) {
      console.error('❌ Error querying information_schema:', error.message);
      
      // Fallback: Try a simple query approach
      console.log('🔄 Trying fallback approach...');
      
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('information_schema.tables')
        .select('table_name, table_type')
        .eq('table_schema', 'public')
        .like('table_name', 'vocabulary%');
        
      if (fallbackError) {
        console.error('❌ Fallback also failed:', fallbackError.message);
        return;
      }
      
      console.log('✅ Fallback succeeded:', fallbackData);
      return;
    }
    
    console.log('📋 Found tables:', data);
    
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
    
    const foundTables = data ? data.map(row => row.table_name) : [];
    
    console.log('\n📊 Table Status:');
    expectedTables.forEach(tableName => {
      const exists = foundTables.includes(tableName);
      console.log(`   ${exists ? '✅' : '❌'} ${tableName}`);
    });
    
    console.log(`\nSummary: ${foundTables.length}/${expectedTables.length} tables found`);
    
    return foundTables.length === expectedTables.length;
    
  } catch (error) {
    console.error('💥 Error:', error.message);
    return false;
  }
}

checkTablesWithSQL().then(success => {
  if (success) {
    console.log('🎉 All vocabulary tables are ready!');
  } else {
    console.log('⚠️  Some tables are missing or there was an error.');
  }
}).catch(console.error);