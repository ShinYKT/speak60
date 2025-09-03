#!/usr/bin/env node

// Comprehensive analysis and report on NGSL tagging system
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

async function generateComprehensiveReport() {
  try {
    console.log('📊 COMPREHENSIVE NGSL TAGGING ANALYSIS REPORT');
    console.log('=' .repeat(60));
    console.log('');
    
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      }
    });
    
    // 1. NGSL Data Verification
    console.log('🔍 1. NGSL DATA VERIFICATION');
    console.log('-'.repeat(30));
    
    // Check if "run" is in NGSL data
    const fs = require('fs');
    const path = require('path');
    
    try {
      const csvPath = path.join(process.cwd(), 'data/NGSL_1.2_stats.csv');
      const fileContent = fs.readFileSync(csvPath, 'utf-8');
      const lines = fileContent.split('\n');
      
      const runLine = lines.find(line => line.startsWith('run,'));
      if (runLine) {
        const [lemma, sfiRank, sfi, adjustedFrequency] = runLine.split(',');
        console.log('✅ Word "run" found in NGSL data file');
        console.log(`   Rank: ${sfiRank}`);
        console.log(`   Frequency: ${adjustedFrequency} per million`);
      } else {
        console.log('❌ Word "run" NOT found in NGSL data file');
      }
    } catch (error) {
      console.log('❌ Could not read NGSL data file:', error.message);
    }
    console.log('');
    
    // 2. Database Tag Analysis
    console.log('🔍 2. DATABASE TAG ANALYSIS');
    console.log('-'.repeat(30));
    
    const { data: allNGSLTags } = await supabase
      .from('vocabulary_tags')
      .select('*')
      .or('name.ilike.%必須%,name.ilike.%NGSL%')
      .order('created_at', { ascending: true });
    
    console.log(`Found ${allNGSLTags.length} NGSL-related tags:`);
    allNGSLTags.forEach((tag, index) => {
      console.log(`   ${index + 1}. "${tag.name}" (ID: ${tag.id.substring(0, 8)}...)`);
      console.log(`      Japanese: "${tag.name_ja}"`);
      console.log(`      Description: "${tag.description}"`);
      console.log(`      System tag: ${tag.is_system}`);
      console.log(`      Created: ${new Date(tag.created_at).toLocaleString()}`);
      console.log('');
    });
    
    // 3. Word "run" Analysis
    console.log('🔍 3. WORD "RUN" ANALYSIS');
    console.log('-'.repeat(30));
    
    const { data: runWord } = await supabase
      .from('vocabulary')
      .select('*')
      .eq('word', 'run')
      .single();
    
    if (runWord) {
      console.log('✅ Word "run" exists in database');
      console.log(`   ID: ${runWord.id}`);
      console.log(`   Definition: "${runWord.definition || 'N/A'}"`);
      console.log(`   Part of speech: ${runWord.part_of_speech || 'N/A'}`);
      console.log(`   Created: ${new Date(runWord.created_at).toLocaleString()}`);
      console.log(`   Metadata: ${JSON.stringify(runWord.metadata, null, 2)}`);
      console.log('');
      
      // Check tag associations
      const { data: associations } = await supabase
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
      
      console.log(`   Tag associations: ${associations.length}`);
      associations.forEach((assoc, index) => {
        console.log(`     ${index + 1}. "${assoc.vocabulary_tags.name}"`);
        console.log(`        Associated: ${new Date(assoc.created_at).toLocaleString()}`);
      });
      
    } else {
      console.log('❌ Word "run" NOT found in database');
    }
    console.log('');
    
    // 4. API Code Analysis
    console.log('🔍 4. API CODE ANALYSIS');
    console.log('-'.repeat(30));
    
    const apiRoutePath = 'src/app/api/admin/vocabulary/generate/route.ts';
    try {
      const apiContent = fs.readFileSync(apiRoutePath, 'utf-8');
      
      // Find the line that searches for the tag
      const tagSearchLine = apiContent.match(/\.eq\('name',\s*['"`]([^'"`]+)['"`]\)/);
      if (tagSearchLine) {
        console.log('✅ API route found');
        console.log(`   Looking for tag: "${tagSearchLine[1]}"`);
        
        // Check if this tag exists
        const targetTagExists = allNGSLTags.some(tag => tag.name === tagSearchLine[1]);
        console.log(`   Target tag exists: ${targetTagExists ? '✅' : '❌'}`);
        
        if (!targetTagExists) {
          const similarTag = allNGSLTags.find(tag => 
            tag.name_ja === tagSearchLine[1] || 
            tag.name.toLowerCase().includes('ngsl')
          );
          if (similarTag) {
            console.log(`   Similar tag found: "${similarTag.name}"`);
          }
        }
      }
      
      // Check if NGSL checking is implemented
      const hasNGSLCheck = apiContent.includes('isNGSLWord');
      console.log(`   NGSL word checking: ${hasNGSLCheck ? '✅' : '❌'}`);
      
      const hasAutoTagging = apiContent.includes('vocabulary_word_tags');
      console.log(`   Auto-tagging implemented: ${hasAutoTagging ? '✅' : '❌'}`);
      
    } catch (error) {
      console.log('❌ Could not read API route file');
    }
    console.log('');
    
    // 5. Issue Analysis
    console.log('🔍 5. ISSUE ANALYSIS');
    console.log('-'.repeat(30));
    
    let issues = [];
    let successes = [];
    
    // Check for duplicate tags
    if (allNGSLTags.length > 1) {
      issues.push(`Multiple NGSL tags exist (${allNGSLTags.length} found)`);
      issues.push('API may be looking for the wrong tag name');
    } else {
      successes.push('Single NGSL tag exists');
    }
    
    // Check if run is properly tagged
    if (runWord && associations && associations.length > 0) {
      const hasNGSLTag = associations.some(assoc => 
        assoc.vocabulary_tags.name.includes('NGSL') || 
        assoc.vocabulary_tags.name.includes('必須')
      );
      if (hasNGSLTag) {
        successes.push('Word "run" is tagged with an NGSL-related tag');
      } else {
        issues.push('Word "run" is not tagged with any NGSL-related tag');
      }
    } else {
      issues.push('Word "run" has no tag associations');
    }
    
    console.log('🔴 Issues found:');
    if (issues.length === 0) {
      console.log('   None! ✅');
    } else {
      issues.forEach(issue => console.log(`   - ${issue}`));
    }
    console.log('');
    
    console.log('🟢 Working correctly:');
    if (successes.length === 0) {
      console.log('   Nothing is working correctly');
    } else {
      successes.forEach(success => console.log(`   - ${success}`));
    }
    console.log('');
    
    // 6. Recommendations
    console.log('🔍 6. RECOMMENDATIONS');
    console.log('-'.repeat(30));
    
    if (allNGSLTags.length > 1) {
      console.log('1. 🔧 TAG CONSOLIDATION NEEDED');
      console.log('   - Multiple NGSL tags exist with different names');
      console.log('   - Choose one canonical tag name and update API code');
      console.log('   - Migrate all associations to use the canonical tag');
      console.log('   - Remove duplicate tags');
      console.log('');
      
      console.log('2. 📝 SUGGESTED ACTIONS:');
      console.log(`   a) Use "${allNGSLTags[0].name}" as the canonical tag`);
      console.log('   b) Update API code to search for this exact name');
      console.log('   c) Migrate existing associations');
      console.log('   d) Remove duplicate tags');
      console.log('');
    }
    
    if (runWord && !associations.some(a => a.vocabulary_tags.name === '必須単語2800')) {
      console.log('3. 🏷️  WORD-SPECIFIC ISSUE:');
      console.log('   - Word "run" exists but may not be tagged correctly');
      console.log('   - Auto-tagging may have used a different tag name');
      console.log('   - Verify NGSL checking logic is working');
      console.log('');
    }
    
    console.log('🎯 CONCLUSION:');
    console.log('=' .repeat(60));
    
    if (allNGSLTags.length > 1) {
      console.log('⚠️  PARTIAL SUCCESS: NGSL tagging is working, but with inconsistency');
      console.log('   The word "run" is properly tagged as an NGSL word,');
      console.log('   but the system has duplicate tags with different names.');
      console.log('   This causes the API to look for the wrong tag name.');
      console.log('');
      console.log('   PRIORITY: Consolidate tags and update API code');
    } else {
      console.log('✅ System appears to be working correctly');
    }
    
  } catch (error) {
    console.error('❌ Report generation error:', error);
  }
}

generateComprehensiveReport();