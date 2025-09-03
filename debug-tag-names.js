#!/usr/bin/env node

// Script to debug tag name discrepancies
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

async function debugTagNames() {
  try {
    console.log('🔍 Debugging tag name discrepancies...\n');
    
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      }
    });
    
    // Get all tags that contain "必須" or "NGSL" 
    console.log('🔍 All tags containing "必須" or "NGSL":');
    const { data: allNGSLTags, error } = await supabase
      .from('vocabulary_tags')
      .select('*')
      .or('name.ilike.%必須%,name.ilike.%NGSL%');
    
    if (error) {
      console.error('❌ Error:', error);
      return;
    }
    
    console.log('Found tags:');
    allNGSLTags.forEach(tag => {
      console.log(`  - ID: ${tag.id}`);
      console.log(`    Name: "${tag.name}"`);
      console.log(`    Name JA: "${tag.name_ja}"`);
      console.log(`    Description: "${tag.description}"`);
      console.log('');
    });
    
    // Get the "run" word again
    const { data: runWord } = await supabase
      .from('vocabulary')
      .select('*')
      .eq('word', 'run')
      .single();
    
    if (!runWord) {
      console.log('❌ Run word not found');
      return;
    }
    
    console.log('📝 Word "run" details:');
    console.log(`  ID: ${runWord.id}`);
    console.log('');
    
    // Get all tag associations for "run" with full tag details
    console.log('🔍 All tag associations for "run":');
    const { data: associations, error: assocError } = await supabase
      .from('vocabulary_word_tags')
      .select(`
        id,
        created_at,
        vocabulary_tags (
          id,
          name,
          name_ja,
          description
        )
      `)
      .eq('vocabulary_id', runWord.id);
    
    if (assocError) {
      console.error('❌ Error:', assocError);
      return;
    }
    
    console.log(`Found ${associations.length} association(s):`);
    associations.forEach(assoc => {
      console.log(`  - Association ID: ${assoc.id}`);
      console.log(`    Tag ID: ${assoc.vocabulary_tags.id}`);
      console.log(`    Tag Name: "${assoc.vocabulary_tags.name}"`);
      console.log(`    Tag Name JA: "${assoc.vocabulary_tags.name_ja}"`);
      console.log(`    Created: ${assoc.created_at}`);
      console.log('');
    });
    
    // Now let's test exact matching
    console.log('🔍 Testing exact tag name matches:');
    
    const testNames = ['必須単語2800', 'NGSL 2800', '必須単語2800 '];
    
    for (const name of testNames) {
      const { data: tag } = await supabase
        .from('vocabulary_tags')
        .select('*')
        .eq('name', name);
      
      console.log(`  "${name}": ${tag && tag.length > 0 ? `✅ Found (ID: ${tag[0].id})` : '❌ Not found'}`);
    }
    
    // Check if there's a tag association using the correct tag ID
    console.log('\n🔍 Testing association with each found NGSL tag:');
    
    for (const tag of allNGSLTags) {
      const { data: assoc } = await supabase
        .from('vocabulary_word_tags')
        .select('*')
        .eq('vocabulary_id', runWord.id)
        .eq('tag_id', tag.id);
      
      const hasAssoc = assoc && assoc.length > 0;
      console.log(`  Tag "${tag.name}": ${hasAssoc ? '✅ Associated' : '❌ Not associated'}`);
    }
    
  } catch (error) {
    console.error('❌ Script error:', error);
  }
}

debugTagNames();