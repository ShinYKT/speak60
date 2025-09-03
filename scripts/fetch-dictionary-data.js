const fs = require('fs').promises;
const path = require('path');

// 単語データを保存する配列
let dictionaryData = [];

// APIから単語情報を取得する関数
async function fetchWordData(word) {
  try {
    // Free Dictionary APIにリクエストを送信
    const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
    
    if (!response.ok) {
      console.log(`❌ Word not found: ${word}`);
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
      // 最大3つの意味を取得
      const meanings = data[0].meanings.slice(0, 3);
      
      for (const meaning of meanings) {
        const meaningData = {
          partOfSpeech: meaning.partOfSpeech,
          definitions: []
        };
        
        // 各意味の定義と例文を取得（最大2つ）
        const definitions = meaning.definitions.slice(0, 2);
        for (const definition of definitions) {
          const definitionData = {
            definition: definition.definition,
            example: definition.example || ''
          };
          meaningData.definitions.push(definitionData);
        }
        
        wordData.meanings.push(meaningData);
      }
    }
    
    console.log(`✅ Fetched data for: ${word}`);
    return wordData;
  } catch (error) {
    console.log(`❌ Error fetching data for: ${word}`, error.message);
    return null;
  }
}

// メイン処理
async function main() {
  try {
    // NGSL単語リストを読み込む
    const ngslWordsPath = path.join(__dirname, '../data/ngsl-words.json');
    const ngslWordsData = await fs.readFile(ngslWordsPath, 'utf-8');
    const ngslWords = JSON.parse(ngslWordsData);
    
    console.log(`Loaded ${ngslWords.length} NGSL words`);
    
    // 最初の10個の単語でテスト（全単語で実行する場合はこの制限を削除）
    const testWords = ngslWords.slice(0, 10);
    
    // 各単語の情報を取得
    for (let i = 0; i < testWords.length; i++) {
      const word = testWords[i];
      console.log(`Fetching data for word ${i + 1}/${testWords.length}: ${word}`);
      
      // API制限を考慮して遅延を入れる
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const wordData = await fetchWordData(word);
      if (wordData) {
        dictionaryData.push(wordData);
      }
    }
    
    // 取得したデータをJSONファイルとして保存
    const outputPath = path.join(__dirname, '../data/dictionary-data.json');
    await fs.writeFile(outputPath, JSON.stringify(dictionaryData, null, 2));
    console.log(`Saved dictionary data to ${outputPath}`);
    
    // 統計情報を表示
    console.log(`\n📊 Statistics:`);
    console.log(`- Total words processed: ${testWords.length}`);
    console.log(`- Words with data: ${dictionaryData.length}`);
    console.log(`- Success rate: ${((dictionaryData.length / testWords.length) * 100).toFixed(2)}%`);
  } catch (error) {
    console.error('Error in main process:', error);
  }
}

// スクリプトを実行
main();