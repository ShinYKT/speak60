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

async function testSetVocabularyInsertion() {
  try {
    console.log('🚀 Starting "set" vocabulary test insertion...');
    
    // Read the complete set data
    const setDataPath = path.join(__dirname, '..', 'data', 'vocabulary-set-complete.json');
    const setData = JSON.parse(fs.readFileSync(setDataPath, 'utf8'));
    
    console.log('📖 Loaded complete "set" data');
    console.log(`   - ${setData.meanings.length} meanings`);
    console.log(`   - ${setData.word_family.length} word family forms`);
    console.log(`   - ${setData.collocations.length} collocations`);
    
    // Start transaction-like approach (manual cleanup on error)
    let vocabularyId;
    let insertedData = {
      vocabulary: false,
      meanings: [],
      examples: [],
      word_family: [],
      collocations: [],
      audio: [],
      learning_note: false,
      tags: []
    };
    
    try {
      // 1. Insert main vocabulary entry
      console.log('📝 Inserting main vocabulary entry...');
      const { data: vocabData, error: vocabError } = await supabase
        .from('vocabulary')
        .insert({
          word: setData.vocabulary.word,
          word_japanese: setData.vocabulary.word_japanese,
          phonetic: setData.vocabulary.phonetic,
          cefr: setData.vocabulary.cefr,
          primary_category: setData.vocabulary.primary_category
        })
        .select('id')
        .single();
        
      if (vocabError) {
        console.error('❌ Error inserting vocabulary:', vocabError.message);
        return;
      }
      
      vocabularyId = vocabData.id;
      insertedData.vocabulary = true;
      console.log(`✅ Vocabulary inserted with ID: ${vocabularyId}`);
      
      // 2. Insert meanings and their examples
      console.log('📖 Inserting meanings and examples...');
      for (const meaning of setData.meanings) {
        const { data: meaningData, error: meaningError } = await supabase
          .from('vocabulary_meanings')
          .insert({
            vocabulary_id: vocabularyId,
            part_of_speech: meaning.part_of_speech,
            definition: meaning.definition,
            definition_japanese: meaning.definition_japanese,
            order_index: meaning.order_index
          })
          .select('id')
          .single();
          
        if (meaningError) {
          console.error(`❌ Error inserting meaning "${meaning.definition}":`, meaningError.message);
          continue;
        }
        
        insertedData.meanings.push(meaningData.id);
        console.log(`   ✅ Meaning inserted: ${meaning.part_of_speech} - ${meaning.definition.substring(0, 30)}...`);
        
        // Insert example for this meaning
        if (meaning.example) {
          const { error: exampleError } = await supabase
            .from('vocabulary_examples')
            .insert({
              meaning_id: meaningData.id,
              english: meaning.example.english,
              japanese: meaning.example.japanese
            });
            
          if (exampleError) {
            console.error(`❌ Error inserting example for meaning:`, exampleError.message);
          } else {
            insertedData.examples.push(meaningData.id);
            console.log(`      ✅ Example: ${meaning.example.english.substring(0, 40)}...`);
          }
        }
      }
      
      // 3. Insert word family
      console.log('👨‍👩‍👧‍👦 Inserting word family...');
      for (const family of setData.word_family) {
        const { error: familyError } = await supabase
          .from('vocabulary_word_family')
          .insert({
            vocabulary_id: vocabularyId,
            relation_type: family.relation_type,
            word_form: family.word_form
          });
          
        if (familyError) {
          console.error(`❌ Error inserting family "${family.relation_type}":`, familyError.message);
        } else {
          insertedData.word_family.push(family.relation_type);
          console.log(`   ✅ ${family.relation_type}: ${family.word_form}`);
        }
      }
      
      // 4. Insert collocations
      console.log('🔗 Inserting collocations...');
      for (const collocation of setData.collocations) {
        const { error: collocationError } = await supabase
          .from('vocabulary_collocations')
          .insert({
            vocabulary_id: vocabularyId,
            type: collocation.type,
            value: collocation.value
          });
          
        if (collocationError) {
          console.error(`❌ Error inserting collocation "${collocation.value}":`, collocationError.message);
        } else {
          insertedData.collocations.push(collocation.value);
          console.log(`   ✅ ${collocation.type}: ${collocation.value}`);
        }
      }
      
      // 5. Insert audio entries (with empty URLs for now)
      console.log('🔊 Inserting audio entries...');
      for (const audio of setData.audio) {
        const { error: audioError } = await supabase
          .from('vocabulary_audio')
          .insert({
            vocabulary_id: vocabularyId,
            accent: audio.accent,
            url: audio.url || null
          });
          
        if (audioError) {
          console.error(`❌ Error inserting audio "${audio.accent}":`, audioError.message);
        } else {
          insertedData.audio.push(audio.accent);
          console.log(`   ✅ ${audio.accent} audio slot created`);
        }
      }
      
      // 6. Insert learning note
      console.log('📚 Inserting learning note...');
      const { error: noteError } = await supabase
        .from('vocabulary_learning_notes')
        .insert({
          vocabulary_id: vocabularyId,
          note: setData.learning_note.note
        });
        
      if (noteError) {
        console.error('❌ Error inserting learning note:', noteError.message);
      } else {
        insertedData.learning_note = true;
        console.log(`   ✅ Note: ${setData.learning_note.note.substring(0, 50)}...`);
      }
      
      // 7. Insert tags
      console.log('🏷️ Inserting tags...');
      for (const tagName of setData.tags) {
        // Get existing tag
        const { data: existingTag, error: tagSelectError } = await supabase
          .from('vocabulary_tags')
          .select('id')
          .eq('name', tagName)
          .single();
          
        if (tagSelectError) {
          console.error(`❌ Error finding tag "${tagName}":`, tagSelectError.message);
          continue;
        }
        
        // Link vocabulary to tag
        const { error: linkError } = await supabase
          .from('vocabulary_tag_relations')
          .insert({
            vocabulary_id: vocabularyId,
            tag_id: existingTag.id
          });
          
        if (linkError && linkError.code !== '23505') { // Ignore duplicate key errors
          console.error(`❌ Error linking tag "${tagName}":`, linkError.message);
        } else {
          insertedData.tags.push(tagName);
          console.log(`   ✅ Tag linked: ${tagName}`);
        }
      }
      
      console.log('\n📊 Test Insertion Summary:');
      console.log(`✅ Vocabulary: ${insertedData.vocabulary ? 'SUCCESS' : 'FAILED'}`);
      console.log(`✅ Meanings: ${insertedData.meanings.length}/${setData.meanings.length} inserted`);
      console.log(`✅ Examples: ${insertedData.examples.length}/${setData.meanings.length} inserted`);
      console.log(`✅ Word Family: ${insertedData.word_family.length}/${setData.word_family.length} inserted`);
      console.log(`✅ Collocations: ${insertedData.collocations.length}/${setData.collocations.length} inserted`);
      console.log(`✅ Audio: ${insertedData.audio.length}/${setData.audio.length} inserted`);
      console.log(`✅ Learning Note: ${insertedData.learning_note ? 'SUCCESS' : 'FAILED'}`);
      console.log(`✅ Tags: ${insertedData.tags.length}/${setData.tags.length} linked`);
      
      const totalExpected = 1 + setData.meanings.length * 2 + setData.word_family.length + 
                           setData.collocations.length + setData.audio.length + 1 + setData.tags.length;
      const totalInserted = (insertedData.vocabulary ? 1 : 0) + 
                            insertedData.meanings.length + insertedData.examples.length +
                            insertedData.word_family.length + insertedData.collocations.length +
                            insertedData.audio.length + (insertedData.learning_note ? 1 : 0) +
                            insertedData.tags.length;
      
      console.log(`\n🎯 Overall Success Rate: ${totalInserted}/${totalExpected} (${((totalInserted/totalExpected)*100).toFixed(1)}%)`);
      
      if (totalInserted === totalExpected) {
        console.log('\n🎉 All data inserted successfully! New schema works perfectly.');
        console.log('💡 Ready to proceed with mass vocabulary generation.');
      } else {
        console.log('\n⚠️  Some insertions failed. Check error messages above.');
      }
      
    } catch (error) {
      console.error('💥 Fatal error during insertion:', error.message);
      
      // Attempt cleanup if vocabulary was created
      if (vocabularyId) {
        console.log('🧹 Attempting cleanup...');
        const { error: cleanupError } = await supabase
          .from('vocabulary')
          .delete()
          .eq('id', vocabularyId);
          
        if (cleanupError) {
          console.error('❌ Cleanup failed:', cleanupError.message);
          console.log(`⚠️  Manual cleanup needed for vocabulary ID: ${vocabularyId}`);
        } else {
          console.log('✅ Cleanup successful (cascaded deletions)');
        }
      }
    }
    
  } catch (error) {
    console.error('💥 Fatal error:', error.message);
    process.exit(1);
  }
}

// Run the test
testSetVocabularyInsertion().catch(console.error);