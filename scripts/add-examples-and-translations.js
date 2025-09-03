const fs = require('fs').promises;
const path = require('path');

// 環境変数からDeepL APIキーを取得
require('dotenv').config();
const DEEPL_API_KEY = process.env.DEEPL_API_KEY;

// 改善された辞書データを読み込む関数
async function loadImprovedDictionary() {
  try {
    const dictPath = path.join(__dirname, '../data/ngsl-dictionary-improved.json');
    const fileContent = await fs.readFile(dictPath, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error) {
    console.error('Error loading improved dictionary:', error);
    return [];
  }
}

// Free Dictionary APIから単語情報を取得する関数
async function fetchWordDataFromFreeDictionary(word) {
  try {
    const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
    
    if (!response.ok) {
      console.log(`❌ Word not found in Free Dictionary API: ${word}`);
      return null;
    }
    
    const data = await response.json();
    
    // APIレスポンスから必要な情報を抽出
    const wordData = {
      word: word,
      phonetic: '',
      meanings: []
    };
    
    // 音声データ（音素表記）を取得
    if (data[0].phonetic) {
      wordData.phonetic = data[0].phonetic;
    } else if (data[0].phonetics && data[0].phonetics.length > 0) {
      // 複数の音声データから英語の発音を選択
      const usPronunciation = data[0].phonetics.find(p => p.text);
      if (usPronunciation) {
        wordData.phonetic = usPronunciation.text;
      }
    }
    
    // 意味と例文を取得
    if (data[0].meanings && data[0].meanings.length > 0) {
      for (const meaning of data[0].meanings) {
        const meaningData = {
          partOfSpeech: meaning.partOfSpeech,
          definitions: []
        };
        
        // 各意味の定義と例文を取得
        for (const definition of meaning.definitions) {
          const definitionData = {
            definition: definition.definition,
            example: definition.example || ''
          };
          meaningData.definitions.push(definitionData);
        }
        
        wordData.meanings.push(meaningData);
      }
    }
    
    console.log(`✅ Fetched data from Free Dictionary API for: ${word}`);
    return wordData;
  } catch (error) {
    console.log(`❌ Error fetching data from Free Dictionary API for: ${word}`, error.message);
    return null;
  }
}

// DeepL APIを使用してテキストを翻訳する関数
async function translateText(text, targetLang = 'JA') {
  // 空のテキストや短すぎるテキストは翻訳しない
  if (!text || text.length < 2) {
    return '';
  }
  
  try {
    const response = await fetch('https://api-free.deepl.com/v2/translate', {
      method: 'POST',
      headers: {
        'Authorization': `DeepL-Auth-Key ${DEEPL_API_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        'text': text,
        'target_lang': targetLang
      })
    });
    
    if (!response.ok) {
      console.log(`❌ Translation failed for: ${text}`);
      return '';
    }
    
    const data = await response.json();
    const translatedText = data.translations[0].text;
    
    console.log(`✅ Translated: ${text} -> ${translatedText}`);
    return translatedText;
  } catch (error) {
    console.log(`❌ Error translating: ${text}`, error.message);
    return '';
  }
}

// 品詞が一致する定義を検索する関数
function findMatchingDefinition(baseMeaning, freeDictMeanings) {
  // 同じ品詞を持つ意味を検索
  const matchingMeaning = freeDictMeanings.find(meaning => 
    meaning.partOfSpeech.toLowerCase() === baseMeaning.partOfSpeech.toLowerCase()
  );
  
  // 一致する品詞があれば、最初の定義を使用
  if (matchingMeaning && matchingMeaning.definitions.length > 0) {
    return matchingMeaning.definitions[0];
  }
  
  // 一致する品詞がなければ、最初の意味の最初の定義を使用
  if (freeDictMeanings.length > 0 && freeDictMeanings[0].definitions.length > 0) {
    return freeDictMeanings[0].definitions[0];
  }
  
  // 定義が見つからない場合はnullを返す
  return null;
}

// メイン処理
async function main() {
  try {
    // 改善された辞書データを読み込む
    let improvedDictionary = await loadImprovedDictionary();
    console.log(`Loaded improved dictionary with ${improvedDictionary.length} words`);
    
    // テスト用に最初の5単語を使用
    const testWords = improvedDictionary.slice(0, 5);
    
    // 例文と翻訳を追加したデータを格納する配列
    const enhancedDictionary = [];
    
    for (const baseWordData of testWords) {
      console.log(`\nProcessing word: ${baseWordData.word}`);
      
      // Free Dictionary APIから単語情報を取得
      const freeDictData = await fetchWordDataFromFreeDictionary(baseWordData.word);
      
      // 基本データをコピー
      const enhancedWordData = {
        word: baseWordData.word,
        phonetic: freeDictData?.phonetic || '',
        meanings: []
      };
      
      if (freeDictData) {
        // 基本データの各意味について、Free Dictionary APIのデータと照合
        for (const baseMeaning of baseWordData.meanings) {
          const enhancedMeaning = {
            partOfSpeech: baseMeaning.partOfSpeech,
            definition: baseMeaning.definition,
            example: '',
            definitionJa: '',
            exampleJa: ''
          };
          
          // 一致する定義を検索
          const matchingDefinition = findMatchingDefinition(baseMeaning, freeDictData.meanings);
          
          if (matchingDefinition) {
            enhancedMeaning.example = matchingDefinition.example;
            
            // DeepL APIを使用して翻訳（APIキーが設定されている場合のみ）
            if (DEEPL_API_KEY) {
              // 定義の翻訳
              if (baseMeaning.definition) {
                // API制限を考慮して遅延を入れる
                await new Promise(resolve => setTimeout(resolve, 100));
                enhancedMeaning.definitionJa = await translateText(baseMeaning.definition);
              }
              
              // 例文の翻訳
              if (matchingDefinition.example) {
                // API制限を考慮して遅延を入れる
                await new Promise(resolve => setTimeout(resolve, 100));
                enhancedMeaning.exampleJa = await translateText(matchingDefinition.example);
              }
            }
          }
          
          enhancedWordData.meanings.push(enhancedMeaning);
        }
      } else {
        // Free Dictionary APIからデータが取得できなかった場合、基本データを使用
        enhancedWordData.meanings = baseWordData.meanings.map(meaning => ({
          partOfSpeech: meaning.partOfSpeech,
          definition: meaning.definition,
          example: '',
          definitionJa: '',
          exampleJa: ''
        }));
      }
      
      enhancedDictionary.push(enhancedWordData);
    }
    
    // 結果をJSONファイルとして保存
    const outputPath = path.join(__dirname, '../data/ngsl-dictionary-final.json');
    await fs.writeFile(outputPath, JSON.stringify(enhancedDictionary, null, 2));
    console.log(`\nSaved final dictionary data to ${outputPath}`);
    
    // 統計情報を表示
    console.log('\n📊 Statistics:');
    console.log(`- Total words processed: ${testWords.length}`);
    console.log(`- Words with Free Dictionary API data: ${enhancedDictionary.filter(word => word.phonetic || word.meanings.some(m => m.example)).length}`);
    console.log(`- Words with DeepL translations: ${DEEPL_API_KEY ? enhancedDictionary.filter(word => word.meanings.some(m => m.definitionJa || m.exampleJa)).length : 0}`);
  } catch (error) {
    console.error('Error in main process:', error);
  }
}

// スクリプトを実行
main();