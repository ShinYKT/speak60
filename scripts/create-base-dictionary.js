const fs = require('fs');
const path = require('path');

// NGSL単語リストを読み込む関数
function loadNGSLWords() {
  try {
    const jsonPath = path.join(__dirname, '../data/ngsl-words.json');
    const fileContent = fs.readFileSync(jsonPath, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error) {
    console.error('Error loading NGSL data:', error);
    return [];
  }
}

// ejdic-handのJSONデータを読み込む関数
function loadEJDict() {
  try {
    const dictPath = path.join(__dirname, '../data/ejdict-data.json');
    const fileContent = fs.readFileSync(dictPath, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error) {
    console.error('Error loading EJDict data:', error);
    return {};
  }
}

// ejdic-handのエントリを解析する関数
function parseEJDictEntry(entry) {
  // エントリが文字列でない場合は空の配列を返す
  if (typeof entry !== 'string') {
    return [];
  }

  // ":"で分割して各意味を取得
  const meanings = entry.split(' \\/ ');
  const parsedMeanings = [];

  for (const meaning of meanings) {
    // 最初のスペースで品詞と定義を分割
    const firstSpaceIndex = meaning.indexOf(' ');
    if (firstSpaceIndex === -1) {
      // 品詞がない場合
      parsedMeanings.push({
        partOfSpeech: 'unknown',
        definition: meaning.trim()
      });
      continue;
    }

    let partOfSpeech = meaning.substring(0, firstSpaceIndex).trim();
    let definition = meaning.substring(firstSpaceIndex + 1).trim();

    // 品詞の記号を標準化
    if (partOfSpeech.startsWith('〈') && partOfSpeech.endsWith('〉')) {
      partOfSpeech = partOfSpeech.substring(1, partOfSpeech.length - 1);
    }

    // 品詞が\"C\"の場合、\"noun\"に変換
    if (partOfSpeech === 'C') {
      partOfSpeech = 'noun';
    }
    // 品詞が\"U\"の場合、\"noun\"に変換
    else if (partOfSpeech === 'U') {
      partOfSpeech = 'noun';
    }

    parsedMeanings.push({
      partOfSpeech: partOfSpeech,
      definition: definition
    });
  }

  return parsedMeanings;
}

// 主要な品詞の順序を定義（学習者にとって重要な順）
const primaryPartOfSpeechOrder = [
  'verb', 'noun', 'adjective', 'adverb', 
  'preposition', 'conjunction', 'pronoun', 'interjection'
];

// 品詞の重要度に基づいて意味をソートする関数
function sortMeaningsByImportance(meanings) {
  return meanings.sort((a, b) => {
    const indexA = primaryPartOfSpeechOrder.indexOf(a.partOfSpeech);
    const indexB = primaryPartOfSpeechOrder.indexOf(b.partOfSpeech);
    
    // 両方とも主要品詞リストにない場合
    if (indexA === -1 && indexB === -1) {
      return 0;
    }
    
    // aが主要品詞リストにない場合
    if (indexA === -1) {
      return 1;
    }
    
    // bが主要品詞リストにない場合
    if (indexB === -1) {
      return -1;
    }
    
    // 両方とも主要品詞リストにある場合
    return indexA - indexB;
  });
}

// メイン処理
function main() {
  // NGSL単語リストを読み込む
  const ngslWords = loadNGSLWords();
  console.log(`Loaded ${ngslWords.length} NGSL words`);
  
  // ejdic-handのデータを読み込む
  const ejdict = loadEJDict();
  console.log(`Loaded EJDict with ${Object.keys(ejdict).length} entries`);
  
  // 結果を格納する配列
  const dictionaryData = [];
  
  // 最初の10単語でテスト
  const testWords = ngslWords.slice(0, 10);
  
  for (const word of testWords) {
    console.log(`Processing word: ${word}`);
    
    // ejdic-handに単語が存在するかチェック
    if (ejdict[word]) {
      // エントリを解析
      const meanings = parseEJDictEntry(ejdict[word]);
      
      // 意味を重要度順にソート
      const sortedMeanings = sortMeaningsByImportance(meanings);
      
      // データを整形
      const wordData = {
        word: word,
        meanings: sortedMeanings
      };
      
      dictionaryData.push(wordData);
    } else {
      console.log(`Word not found in EJDict: ${word}`);
    }
  }
  
  // 結果をJSONファイルとして保存
  const outputPath = path.join(__dirname, '../data/ngsl-dictionary-base.json');
  fs.writeFileSync(outputPath, JSON.stringify(dictionaryData, null, 2));
  console.log(`Saved dictionary data to ${outputPath}`);
  
  // 統計情報を表示
  console.log('\n📊 Statistics:');
  console.log(`- Total NGSL words processed: ${testWords.length}`);
  console.log(`- Words found in EJDict: ${dictionaryData.length}`);
  console.log(`- Success rate: ${((dictionaryData.length / testWords.length) * 100).toFixed(2)}%`);
}

// スクリプトを実行
main();