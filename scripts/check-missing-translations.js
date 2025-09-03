const fs = require('fs');

function checkMissingTranslations() {
  console.log('Loading vocabulary data...');
  const vocabularyPath = './data/vocabulary-words.json';
  
  if (!fs.existsSync(vocabularyPath)) {
    console.error('Vocabulary data file not found!');
    return;
  }

  const words = JSON.parse(fs.readFileSync(vocabularyPath, 'utf8'));
  console.log(`Found ${words.length} words to check`);

  let missingDefinitionJa = 0;
  let missingExampleJa = 0;
  let missingMainDefinitionJa = 0;

  const missingDefinitions = [];
  const missingExamples = [];

  words.forEach((word, wordIndex) => {
    console.log(`\n--- Checking word: ${word.word} ---`);
    
    // Check main definitionJa
    if (!word.definitionJa) {
      missingMainDefinitionJa++;
      console.log(`  ❌ Missing main definitionJa`);
      missingDefinitions.push({
        word: word.word,
        type: 'main',
        definition: word.definition
      });
    } else {
      console.log(`  ✅ Has main definitionJa`);
    }

    // Check main exampleJa
    if (word.example && !word.exampleJa) {
      missingExampleJa++;
      console.log(`  ❌ Missing main exampleJa for: "${word.example}"`);
      missingExamples.push({
        word: word.word,
        type: 'main',
        example: word.example
      });
    } else if (word.example && word.exampleJa) {
      console.log(`  ✅ Has main exampleJa`);
    }

    // Check all meanings
    word.allMeanings.forEach((meaning, meaningIndex) => {
      meaning.definitions.forEach((def, defIndex) => {
        // Check definitionJa
        if (!def.definitionJa) {
          missingDefinitionJa++;
          console.log(`  ❌ Missing definitionJa for meaning[${meaningIndex}].definition[${defIndex}]: "${def.definition}"`);
          missingDefinitions.push({
            word: word.word,
            type: 'meaning',
            meaningIndex,
            defIndex,
            definition: def.definition
          });
        } else {
          console.log(`  ✅ Has definitionJa for meaning[${meaningIndex}].definition[${defIndex}]`);
        }

        // Check exampleJa
        if (def.example && !def.exampleJa) {
          missingExampleJa++;
          console.log(`  ❌ Missing exampleJa for meaning[${meaningIndex}].definition[${defIndex}]: "${def.example}"`);
          missingExamples.push({
            word: word.word,
            type: 'meaning',
            meaningIndex,
            defIndex,
            example: def.example
          });
        } else if (def.example && def.exampleJa) {
          console.log(`  ✅ Has exampleJa for meaning[${meaningIndex}].definition[${defIndex}]`);
        }
      });
    });
  });

  console.log(`\n=== 翻訳チェック結果 ===`);
  console.log(`- メイン定義の未翻訳: ${missingMainDefinitionJa}`);
  console.log(`- 詳細定義の未翻訳: ${missingDefinitionJa}`);
  console.log(`- 例文の未翻訳: ${missingExampleJa}`);
  console.log(`- 総未翻訳数: ${missingMainDefinitionJa + missingDefinitionJa + missingExampleJa}`);

  if (missingDefinitions.length > 0 || missingExamples.length > 0) {
    console.log(`\n=== 未翻訳項目詳細 ===`);
    
    if (missingDefinitions.length > 0) {
      console.log(`\n--- 未翻訳定義 (${missingDefinitions.length}項目) ---`);
      missingDefinitions.forEach(item => {
        console.log(`${item.word} (${item.type}): "${item.definition}"`);
      });
    }

    if (missingExamples.length > 0) {
      console.log(`\n--- 未翻訳例文 (${missingExamples.length}項目) ---`);
      missingExamples.forEach(item => {
        console.log(`${item.word} (${item.type}): "${item.example}"`);
      });
    }
  } else {
    console.log(`\n🎉 全ての定義と例文に日本語翻訳があります！`);
  }
}

// Run script
checkMissingTranslations();