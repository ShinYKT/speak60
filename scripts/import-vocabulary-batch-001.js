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

async function importVocabularyBatch() {
  try {
    console.log('🚀 Starting vocabulary batch 001 import...');
    
    // Read the vocabulary batch file
    const batchFilePath = path.join(__dirname, '..', 'data', 'vocabulary-batch-001.json');
    const vocabularyData = JSON.parse(fs.readFileSync(batchFilePath, 'utf8'));
    
    console.log(`📖 Loaded ${vocabularyData.length} vocabulary entries`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const entry of vocabularyData) {
      try {
        console.log(`Processing: ${entry.word} (rank ${entry.sfi_rank})`);
        
        // Map difficulty and category to match schema enums
        const difficultyMapping = {
          'beginner': 'A1',
          'elementary': 'A2', 
          'intermediate': 'B1',
          'upper-intermediate': 'B2',
          'advanced': 'C1',
          'proficiency': 'C2'
        };
        
        const categoryMapping = {
          'article': 'basic',
          'verb': 'actions',
          'pronoun': 'basic',
          'preposition': 'basic',
          'conjunction': 'basic',
          'adverb': 'descriptions',
          'auxiliary': 'basic',
          'determiner': 'basic',
          'adjective': 'descriptions',
          'noun': 'things',
          'number': 'basic',
          'ordinal': 'basic'
        };
        
        // Insert the vocabulary entry (without definition fields - they go in vocabulary_meanings)
        const { data: vocabData, error: vocabError } = await supabase
          .from('vocabulary')
          .insert({
            word: entry.word,
            phonetic: entry.phonetic,
            difficulty: difficultyMapping[entry.difficulty] || 'A1',
            category: categoryMapping[entry.category] || 'basic',
            frequency_rank: entry.sfi_rank,
            source: 'imported',
            metadata: {
              sfi_score: entry.sfi_score,
              frequency_per_million: entry.frequency,
              original_category: entry.category,
              original_difficulty: entry.difficulty,
              tags: entry.tags
            }
          })
          .select('id')
          .single();
          
        if (vocabError) {
          console.error(`❌ Error inserting vocabulary for "${entry.word}":`, vocabError.message);
          errorCount++;
          continue;
        }
        
        const vocabularyId = vocabData.id;
        
        // Insert all meanings into vocabulary_meanings table
        for (let i = 0; i < entry.meanings.length; i++) {
          const meaning = entry.meanings[i];
          const { error: meaningError } = await supabase
            .from('vocabulary_meanings')
            .insert({
              vocabulary_id: vocabularyId,
              part_of_speech: meaning.part_of_speech,
              definition: meaning.definition,
              definition_ja: meaning.definition_japanese,
              example: meaning.examples?.[0]?.english || null,
              example_ja: meaning.examples?.[0]?.japanese || null,
              order_index: i
            });
            
          if (meaningError) {
            console.error(`❌ Error inserting meaning ${i} for "${entry.word}":`, meaningError.message);
            errorCount++;
          }
        }
        
        // Insert vocabulary tags if they don't exist and link them
        for (const tagName of entry.tags) {
          // Try to get existing tag
          let { data: existingTag, error: tagSelectError } = await supabase
            .from('vocabulary_tags')
            .select('id')
            .eq('name', tagName)
            .single();
            
          let tagId;
          
          if (tagSelectError && tagSelectError.code === 'PGRST116') {
            // Tag doesn't exist, create it
            const tagNameMapping = {
              'ngsl': 'NGSL語彙',
              'essential': '必須語彙',
              'function_word': '機能語',
              'irregular_verb': '不規則動詞',
              'pronoun': '代名詞',
              'auxiliary_verb': '助動詞',
              'conjunction': '接続詞',
              'question_word': '疑問詞',
              'relative_pronoun': '関係代名詞',
              'movement': '動作',
              'communication': 'コミュニケーション',
              'knowledge': '知識',
              'comparative': '比較',
              'quantifier': '数量詞',
              'acquisition': '取得',
              'preference': '好み',
              'time': '時間',
              'cognition': '認知',
              'creation': '創造',
              'temporal': '時間的',
              'abstract': '抽象的',
              'perception': '知覚',
              'direction': '方向',
              'social': '社会的',
              'quality': '品質',
              'action': '行動',
              'negation': '否定',
              'manner': '方法',
              'health': '健康',
              'causation': '因果関係',
              'intensifier': '強調語',
              'restriction': '制限',
              'limitation': '限定',
              'addition': '追加',
              'sequence': '順序',
              'present': '現在',
              'utilization': '活用',
              'comparison': '比較',
              'conditional': '条件',
              'future': '未来',
              'ability': '能力',
              'possibility': '可能性',
              'permission': '許可',
              'desire': '欲求',
              'transfer': '移動',
              'order': '順序',
              'novelty': '新しさ',
              'method': '方法',
              'discovery': '発見',
              'position': '位置',
              'indefinite': '不定',
              'location': '場所',
              'general': '一般',
              'object': '物体',
              'superlative': '最上級',
              'obligation': '義務',
              'necessity': '必要性',
              'degree': '程度',
              'correctness': '正確性',
              'emphasis': '強調',
              'meaning': '意味',
              'deictic': '指示',
              'plurality': '複数',
              'reference': '参照',
              'body_part': '身体部位'
            };
            
            const { data: newTag, error: tagInsertError } = await supabase
              .from('vocabulary_tags')
              .insert({
                name: tagName,
                name_ja: tagNameMapping[tagName] || tagName,
                description: `Auto-generated tag for ${tagName}`,
                description_ja: `${tagNameMapping[tagName] || tagName}の自動生成タグ`
              })
              .select('id')
              .single();
              
            if (tagInsertError) {
              console.error(`❌ Error creating tag "${tagName}":`, tagInsertError.message);
              continue;
            }
            
            tagId = newTag.id;
          } else if (tagSelectError) {
            console.error(`❌ Error selecting tag "${tagName}":`, tagSelectError.message);
            continue;
          } else {
            tagId = existingTag.id;
          }
          
          // Link vocabulary to tag (many-to-many relationship)
          const { error: linkError } = await supabase
            .from('vocabulary_word_tags')
            .insert({
              vocabulary_id: vocabularyId,
              tag_id: tagId
            });
            
          if (linkError && linkError.code !== '23505') { // Ignore duplicate key errors
            console.error(`❌ Error linking tag "${tagName}" to "${entry.word}":`, linkError.message);
          }
        }
        
        successCount++;
        console.log(`✅ Successfully imported: ${entry.word}`);
        
      } catch (entryError) {
        console.error(`❌ Unexpected error processing "${entry.word}":`, entryError.message);
        errorCount++;
      }
    }
    
    console.log('\n📊 Import Summary:');
    console.log(`✅ Successfully imported: ${successCount} entries`);
    console.log(`❌ Failed imports: ${errorCount} entries`);
    console.log(`📈 Success rate: ${((successCount / vocabularyData.length) * 100).toFixed(1)}%`);
    
    if (successCount > 0) {
      console.log('\n🎉 Vocabulary batch 001 import completed successfully!');
      console.log('📝 Next steps: Run the next batch import or verify data in the vocabulary page.');
    }
    
  } catch (error) {
    console.error('💥 Fatal error during import:', error.message);
    process.exit(1);
  }
}

// Run the import
importVocabularyBatch().catch(console.error);