const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error('Missing required environment variables:');
  console.error('NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl);
  console.error('SUPABASE_SERVICE_ROLE_KEY:', !!supabaseServiceRoleKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function checkVocabularySchema() {
  try {
    console.log('🔍 Checking vocabulary table schema...');
    
    // Try to get table information using PostgreSQL information schema
    const { data: columns, error } = await supabase.rpc('get_table_columns', {
      table_name: 'vocabulary'
    });
    
    if (error) {
      console.log('RPC failed, trying alternative method...');
      
      // Alternative: Try to select from an empty table to see column structure
      const { data, error: selectError } = await supabase
        .from('vocabulary')
        .select('*')
        .limit(0);
        
      if (selectError) {
        console.error('❌ Error accessing vocabulary table:', selectError.message);
        
        // Try to check if table exists
        const { data: tables, error: tableError } = await supabase.rpc('check_table_exists', {
          table_name: 'vocabulary'
        });
        
        if (tableError) {
          console.log('Checking available tables...');
          const { data: allTables, error: allError } = await supabase
            .from('information_schema.tables')
            .select('table_name')
            .eq('table_schema', 'public');
            
          if (!allError) {
            console.log('Available tables:', allTables.map(t => t.table_name));
          }
        }
      } else {
        console.log('✅ Vocabulary table accessible, but empty');
        
        // Try a simple insert to see what columns are expected
        const { error: insertError } = await supabase
          .from('vocabulary')
          .insert({
            word: 'test_word_123',
            part_of_speech: 'noun'
          });
          
        if (insertError) {
          console.log('❌ Insert error reveals required columns:', insertError.message);
        } else {
          // Clean up test record
          await supabase
            .from('vocabulary')
            .delete()
            .eq('word', 'test_word_123');
          console.log('✅ Test insert successful');
        }
      }
    } else {
      console.log('✅ Table schema retrieved:', columns);
    }
    
  } catch (error) {
    console.error('💥 Fatal error:', error.message);
  }
}

// Run the check
checkVocabularySchema().catch(console.error);