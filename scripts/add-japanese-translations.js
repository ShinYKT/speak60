const fs = require('fs').promises;
const path = require('path');
require('dotenv').config(); // .envファイルから環境変数を読み込む

// DeepL APIキーを環境変数から取得
const DEEPL_API_KEY = process.env.DEEPL_API_KEY;

// DeepL APIを使用してテキストを翻訳する関数（プロプラン用）
async function translateText(text, targetLang = 'JA') {
  // 空のテキストや短すぎるテキストは翻訳しない
  if (!text || text.length < 2) {
    return '';
  }
  
  try {
    const response = await fetch('https://api.deepl.com/v2/translate', {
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
      const errorText = await response.text();
      console.log(`❌ Translation failed for: ${text}`);
      console.log(`Status: ${response.status}, Error: ${errorText}`);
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

// 辞書データに日本語訳を追加する関数
async function addJapaneseTranslations(dictionaryData) {
  // 各単語のデータに日本語訳を追加
  for (let i = 0; i < dictionaryData.length; i++) {
    const wordData = dictionaryData[i];
    console.log(`Translating word ${i + 1}/${dictionaryData.length}: ${wordData.word}`);
    
    // 音素表記を翻訳（必要に応じて）
    // 今回は音素表記は翻訳しない
    
    // 各意味の定義と例文を翻訳
    for (const meaning of wordData.meanings) {
      for (const definition of meaning.definitions) {
        // 定義を翻訳
        if (definition.definition) {
          // API制限を考慮して遅延を入れる
          await new Promise(resolve => setTimeout(resolve, 100));
          definition.definitionJa = await translateText(definition.definition);
        }
        
        // 例文を翻訳
        if (definition.example) {
          // API制限を考慮して遅延を入れる
          await new Promise(resolve => setTimeout(resolve, 100));
          definition.exampleJa = await translateText(definition.example);
        }
      }
    }
  }
  
  return dictionaryData;
}

// メイン処理
async function main() {
  try {
    // 環境変数にDeepL APIキーが設定されているか確認
    if (!DEEPL_API_KEY) {
      console.log('⚠️  DeepL API key not found. Please set DEEPL_API_KEY in .env file.');
      return;
    }
    
    // 辞書データを読み込む
    const dictionaryDataPath = path.join(__dirname, '../data/dictionary-data.json');
    const dictionaryDataContent = await fs.readFile(dictionaryDataPath, 'utf-8');
    let dictionaryData = JSON.parse(dictionaryDataContent);
    
    console.log(`Loaded dictionary data for ${dictionaryData.length} words`);
    
    // 日本語訳を追加
    dictionaryData = await addJapaneseTranslations(dictionaryData);
    
    // 更新されたデータを保存
    const outputPath = path.join(__dirname, '../data/dictionary-data-ja.json');
    await fs.writeFile(outputPath, JSON.stringify(dictionaryData, null, 2));
    console.log(`Saved translated dictionary data to ${outputPath}`);
    
    console.log('\n📊 Translation completed!');
  } catch (error) {
    console.error('Error in main process:', error);
  }
}

// スクリプトを実行
main();