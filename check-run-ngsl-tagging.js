#!/usr/bin/env node

// Script to check if the word "run" has been properly tagged with "必須単語2800" in the database
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

async function checkRunNGSLTagging() {
  try {
    console.log('🔍 Checking NGSL tagging for the word "run"...\n');
    
    // Create Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('❌ Missing Supabase environment variables');
      console.error('   NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? 'Set' : 'Missing');
      console.error('   SUPABASE_SERVICE_ROLE_KEY:', serviceRoleKey ? 'Set' : 'Missing');
      return;
    }
    
    console.log('✅ Supabase environment variables found');
    console.log('📡 Connecting to database...\n');
    
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      }
    });
    
    // Step 1: Check if the word "run" exists in vocabulary table
    console.log('🔍 Step 1: Checking if "run" exists in vocabulary table...');
    const { data: vocabData, error: vocabError } = await supabase
      .from('vocabulary')
      .select('*')
      .eq('word', 'run');
    
    if (vocabError) {
      console.error('❌ Error querying vocabulary:', vocabError);
      return;
    }
    
    if (!vocabData || vocabData.length === 0) {
      console.log('❌ Word "run" not found in vocabulary table');
      console.log('💡 The word needs to be added to the database first');
      return;
    }
    
    console.log('✅ Word "run" found in vocabulary table');
    console.log(`   ID: ${vocabData[0].id}`);
    console.log(`   Definition: ${vocabData[0].definition}`);
    console.log(`   Part of speech: ${vocabData[0].part_of_speech}`);
    console.log(`   Metadata:`, vocabData[0].metadata);
    console.log('');
    
    // Step 2: Check if "必須単語2800" tag exists
    console.log('🔍 Step 2: Checking if "必須単語2800" tag exists...');
    const { data: tagData, error: tagError } = await supabase
      .from('vocabulary_tags')
      .select('*')
      .eq('name', '必須単語2800');
    
    if (tagError) {
      console.error('❌ Error querying tags:', tagError);
      return;
    }
    
    if (!tagData || tagData.length === 0) {
      console.log('❌ Tag "必須単語2800" not found in vocabulary_tags table');
      console.log('💡 The NGSL tag needs to be created first');
      return;
    }
    
    console.log('✅ Tag "必須単語2800" found in vocabulary_tags table');
    console.log(`   ID: ${tagData[0].id}`);
    console.log(`   Japanese name: ${tagData[0].name_ja}`);
    console.log(`   Description: ${tagData[0].description}`);
    console.log(`   Is system tag: ${tagData[0].is_system}`);
    console.log('');
    
    // Step 3: Check if "run" is associated with the NGSL tag
    console.log('🔍 Step 3: Checking if "run" is tagged with "必須単語2800"...');
    const { data: associationData, error: associationError } = await supabase
      .from('vocabulary_word_tags')
      .select('*')
      .eq('vocabulary_id', vocabData[0].id)
      .eq('tag_id', tagData[0].id);
    
    if (associationError) {
      console.error('❌ Error querying word-tag associations:', associationError);
      return;
    }
    
    if (!associationData || associationData.length === 0) {
      console.log('❌ Word "run" is NOT tagged with "必須単語2800"');
      console.log('💡 The automatic NGSL tagging may not be working correctly');
      console.log('');
      
      // Check all tags for this word
      console.log('🔍 Checking all tags associated with "run"...');
      const { data: allTagsData, error: allTagsError } = await supabase
        .from('vocabulary_word_tags')
        .select(`
          *,
          vocabulary_tags (
            name,
            name_ja,
            description
          )
        `)
        .eq('vocabulary_id', vocabData[0].id);
      
      if (allTagsError) {
        console.error('❌ Error querying all word tags:', allTagsError);
        return;
      }
      
      if (!allTagsData || allTagsData.length === 0) {
        console.log('📝 Word "run" has NO tags assigned');
      } else {
        console.log(`📝 Word "run" has ${allTagsData.length} tag(s) assigned:`);
        allTagsData.forEach(tag => {
          console.log(`   - ${tag.vocabulary_tags.name} (${tag.vocabulary_tags.name_ja})`);
        });
      }
    } else {
      console.log('✅ Word "run" IS properly tagged with "必須単語2800"');
      console.log(`   Association ID: ${associationData[0].id}`);
      console.log(`   Created at: ${associationData[0].created_at}`);
      console.log('🎉 NGSL auto-tagging is working correctly!');
    }
    
    console.log('');
    
    // Step 4: Summary and recommendations
    console.log('📋 SUMMARY:');
    console.log('=' .repeat(50));
    
    const hasWord = vocabData && vocabData.length > 0;
    const hasTag = tagData && tagData.length > 0;
    const hasAssociation = associationData && associationData.length > 0;
    
    console.log(`Word "run" exists in database: ${hasWord ? '✅' : '❌'}`);
    console.log(`NGSL tag "必須単語2800" exists: ${hasTag ? '✅' : '❌'}`);
    console.log(`Word is properly tagged: ${hasAssociation ? '✅' : '❌'}`);
    
    if (hasWord && hasTag && hasAssociation) {
      console.log('\n🎉 RESULT: NGSL tagging system is working correctly for "run"!');
    } else if (hasWord && hasTag && !hasAssociation) {
      console.log('\n⚠️  RESULT: NGSL tagging system needs attention');
      console.log('💡 The word and tag exist, but they are not properly associated');
      console.log('💡 This suggests the auto-tagging logic may not be working');
    } else {
      console.log('\n❌ RESULT: Setup incomplete');
      if (!hasWord) console.log('💡 Need to add the word "run" to the database');
      if (!hasTag) console.log('💡 Need to create the "必須単語2800" tag');
    }
    
  } catch (error) {
    console.error('❌ Script error:', error);
  }
}

// Run the check
checkRunNGSLTagging();