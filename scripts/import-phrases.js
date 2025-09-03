#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const supabaseUrl = 'http://127.0.0.1:54321';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function importPhrases() {
  try {
    console.log('🚀 フレーズデータの移行を開始します...');
    
    // Load phrases data
    const phrasesPath = path.join(__dirname, '../data/phrases-365-complete.json');
    const rawData = fs.readFileSync(phrasesPath, 'utf8');
    const data = JSON.parse(rawData);
    
    console.log(`📖 ${data.phrases.length}個のフレーズを読み込みました`);
    
    // Clear existing phrases (if any)
    const { error: deleteError } = await supabase
      .from('phrases')
      .delete()
      .neq('id', 'dummy'); // Delete all
    
    if (deleteError) {
      console.warn('⚠️ 既存データの削除でエラー:', deleteError.message);
    } else {
      console.log('🗑️ 既存のフレーズデータをクリアしました');
    }
    
    // Transform and insert phrases
    const transformedPhrases = data.phrases.map(phrase => ({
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
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));
    
    console.log('📝 フレーズデータを変換中...');
    
    // Insert phrases in batches
    const batchSize = 50;
    let inserted = 0;
    
    for (let i = 0; i < transformedPhrases.length; i += batchSize) {
      const batch = transformedPhrases.slice(i, i + batchSize);
      
      const { data: insertedData, error } = await supabase
        .from('phrases')
        .insert(batch)
        .select('id');
      
      if (error) {
        console.error(`❌ バッチ ${Math.floor(i/batchSize) + 1} でエラー:`, error);
        throw error;
      }
      
      inserted += insertedData.length;
      console.log(`✅ ${inserted}/${transformedPhrases.length} フレーズを挿入完了`);
    }
    
    // Verify insertion
    const { data: verifyData, error: verifyError } = await supabase
      .from('phrases')
      .select('id, day_index, text, category')
      .order('day_index')
      .limit(5);
    
    if (verifyError) {
      throw verifyError;
    }
    
    console.log('\n🔍 挿入されたデータの確認:');
    verifyData.forEach(phrase => {
      console.log(`  Day ${phrase.day_index}: "${phrase.text}" (${phrase.category})`);
    });
    
    // Summary
    const { data: countData, error: countError } = await supabase
      .from('phrases')
      .select('id', { count: 'exact' });
    
    if (!countError) {
      console.log(`\n🎉 移行完了! 合計 ${countData.length} フレーズを挿入しました`);
    }
    
    // Check categories
    const { data: categoryData, error: categoryError } = await supabase
      .from('phrases')
      .select('category', { count: 'exact' })
      .order('category');
    
    if (!categoryError) {
      const categories = [...new Set(categoryData.map(p => p.category))];
      console.log(`📊 カテゴリ数: ${categories.length}`);
      console.log(`📋 カテゴリ一覧: ${categories.join(', ')}`);
    }
    
  } catch (error) {
    console.error('❌ 移行エラー:', error);
    process.exit(1);
  }
}

// Estimate phrase duration based on text length and complexity
function estimateDuration(text) {
  const words = text.split(' ').length;
  const baseTime = words * 0.6; // 0.6 seconds per word
  const complexityFactor = text.includes('?') ? 1.2 : 1.0; // Questions take longer
  return Math.round((baseTime * complexityFactor) * 10) / 10; // Round to 1 decimal
}

// Execute import
if (require.main === module) {
  importPhrases();
}

module.exports = { importPhrases };