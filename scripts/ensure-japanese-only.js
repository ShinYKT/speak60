const fs = require('fs');

// 英語の定義に対する追加の日本語翻訳
const additionalTranslations = {
  // より良い日本語定義に置き換え
  'hello': {
    meanings: [
      {
        partOfSpeech: 'noun',
        definitions: [
          { definition: 'あいさつの言葉「こんにちは」' }
        ]
      },
      {
        partOfSpeech: 'verb', 
        definitions: [
          { definition: '「こんにちは」と挨拶する' }
        ]
      },
      {
        partOfSpeech: 'interjection',
        definitions: [
          { definition: '人に会った時や到着を知らせる時の挨拶' },
          { definition: '電話に出る時の挨拶' },
          { definition: '誰かがいるか確認する時の呼びかけ' }
        ]
      }
    ]
  },
  'world': {
    meanings: [
      {
        partOfSpeech: 'noun',
        definitions: [
          { definition: '世界、地球、人類社会全体' },
          { definition: '宇宙' },
          { definition: '地球' }
        ]
      },
      {
        partOfSpeech: 'verb',
        definitions: [
          { definition: '地球規模で考える' },
          { definition: '現実的にする' }
        ]
      }
    ]
  },
  'good': {
    meanings: [
      {
        partOfSpeech: 'adjective',
        definitions: [
          { definition: '良い、上手な、優秀な' },
          { definition: '能力が高い' },
          { definition: '品質が良い' }
        ]
      },
      {
        partOfSpeech: 'interjection',
        definitions: [
          { definition: '良い！満足や賞賛の感嘆詞' }
        ]
      }
    ]
  }
};

function enhanceJapaneseContent() {
  console.log('Loading vocabulary data...');
  const vocabularyPath = './data/vocabulary-words.json';
  
  if (!fs.existsSync(vocabularyPath)) {
    console.error('Vocabulary data file not found!');
    return;
  }

  const words = JSON.parse(fs.readFileSync(vocabularyPath, 'utf8'));
  console.log(`Found ${words.length} words to process`);

  const updatedWords = words.map(word => {
    const enhancement = additionalTranslations[word.word.toLowerCase()];
    
    if (enhancement) {
      console.log(`Enhancing ${word.word} with better Japanese definitions`);
      
      // 全ての意味を日本語で置き換え
      const enhancedMeanings = enhancement.meanings.map((enhancedMeaning, index) => {
        const originalMeaning = word.allMeanings[index] || { partOfSpeech: enhancedMeaning.partOfSpeech, definitions: [] };
        
        return {
          partOfSpeech: enhancedMeaning.partOfSpeech,
          definitions: enhancedMeaning.definitions.map((enhancedDef, defIndex) => {
            const originalDef = originalMeaning.definitions[defIndex] || {};
            
            return {
              definition: enhancedDef.definition, // 完全に日本語に置き換え
              definitionJa: enhancedDef.definition,
              example: originalDef.example,
              exampleJa: originalDef.exampleJa
            };
          })
        };
      });
      
      return {
        ...word,
        allMeanings: enhancedMeanings
      };
    }
    
    // その他の単語は既存の日本語翻訳を使用
    return {
      ...word,
      allMeanings: word.allMeanings.map(meaning => ({
        ...meaning,
        definitions: meaning.definitions.map(def => ({
          ...def,
          definition: def.definitionJa || def.definition, // 日本語を優先
          definitionJa: def.definitionJa || def.definition
        }))
      }))
    };
  });

  // バックアップを作成
  const backupPath = `${vocabularyPath}.backup.japanese.${Date.now()}`;
  fs.writeFileSync(backupPath, fs.readFileSync(vocabularyPath));
  console.log(`Backup created: ${backupPath}`);

  // 更新されたデータを保存
  fs.writeFileSync(vocabularyPath, JSON.stringify(updatedWords, null, 2));
  console.log(`Successfully updated ${vocabularyPath}`);

  console.log('\n日本語化完了: 例文以外はすべて日本語表示になります');
}

// スクリプト実行
enhanceJapaneseContent();