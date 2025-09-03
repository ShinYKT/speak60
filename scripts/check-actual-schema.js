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

async function checkActualSchema() {
  try {
    console.log('🔍 Checking actual database schema...');
    
    // Direct SQL query to get column information
    const { data: columns, error } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type, is_nullable, column_default')
      .eq('table_name', 'vocabulary')
      .eq('table_schema', 'public')
      .order('ordinal_position');
    
    if (error) {
      console.error('❌ Error querying schema:', error.message);
      return;
    }
    
    if (columns.length === 0) {
      console.log('❌ No vocabulary table found or no columns');
      
      // Check what tables exist
      const { data: tables, error: tableError } = await supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public')
        .order('table_name');
        
      if (!tableError) {
        console.log('📋 Available tables:');
        tables.forEach(table => console.log(`   - ${table.table_name}`));
      }
      return;
    }
    
    console.log('✅ Vocabulary table columns:');
    console.log('┌─' + '─'.repeat(30) + '┬─' + '─'.repeat(20) + '┬─' + '─'.repeat(10) + '┬─' + '─'.repeat(20) + '┐');
    console.log('│ ' + 'Column Name'.padEnd(29) + '│ ' + 'Data Type'.padEnd(19) + '│ ' + 'Nullable'.padEnd(9) + '│ ' + 'Default'.padEnd(19) + '│');
    console.log('├─' + '─'.repeat(30) + '┼─' + '─'.repeat(20) + '┼─' + '─'.repeat(10) + '┼─' + '─'.repeat(20) + '┤');
    
    columns.forEach(col => {
      console.log('│ ' + col.column_name.padEnd(29) + '│ ' + col.data_type.padEnd(19) + '│ ' + col.is_nullable.padEnd(9) + '│ ' + (col.column_default || 'N/A').substring(0, 19).padEnd(19) + '│');
    });
    
    console.log('└─' + '─'.repeat(30) + '┴─' + '─'.repeat(20) + '┴─' + '─'.repeat(10) + '┴─' + '─'.repeat(20) + '┘');
    
    // Also check for enum types
    const { data: enums, error: enumError } = await supabase
      .from('information_schema.enum_range')
      .select('enumtypid, enumlabel')
      .order('enumsortorder');
      
    if (!enumError && enums.length > 0) {
      console.log('\n🏷️  Available enum values:');
      const enumGroups = {};
      enums.forEach(e => {
        if (!enumGroups[e.enumtypid]) enumGroups[e.enumtypid] = [];
        enumGroups[e.enumtypid].push(e.enumlabel);
      });
      
      Object.entries(enumGroups).forEach(([typeid, labels]) => {
        console.log(`   Type ${typeid}: ${labels.join(', ')}`);
      });
    }
    
  } catch (error) {
    console.error('💥 Fatal error:', error.message);
  }
}

// Run the check
checkActualSchema().catch(console.error);