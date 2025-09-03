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

// ejdic-handのエントリを解析する関数（例文も含む）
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
    let partOfSpeech = 'unknown';
    let definition = meaning.trim();
    
    // 品詞と定義を分離するロジックを改善
    const firstSpaceIndex = meaning.indexOf(' ');
    if (firstSpaceIndex !== -1) {
      const potentialPartOfSpeech = meaning.substring(0, firstSpaceIndex).trim();
      
      // 品詞の記号をチェック
      if (potentialPartOfSpeech.startsWith('〈') && potentialPartOfSpeech.endsWith('〉')) {
        partOfSpeech = potentialPartOfSpeech.substring(1, potentialPartOfSpeech.length - 1);
        definition = meaning.substring(firstSpaceIndex + 1).trim();
      } 
      // 一般的な品詞の略記をチェック
      else if (['noun', 'verb', 'adjective', 'adverb', 'preposition', 'conjunction', 'pronoun', 'interjection'].includes(potentialPartOfSpeech.toLowerCase())) {
        partOfSpeech = potentialPartOfSpeech.toLowerCase();
        definition = meaning.substring(firstSpaceIndex + 1).trim();
      }
      // CやUなどの記号をチェック
      else if (potentialPartOfSpeech === '〈C〉') {
        partOfSpeech = 'noun';
        definition = meaning.substring(firstSpaceIndex + 1).trim();
      }
      else if (potentialPartOfSpeech === '〈U〉') {
        partOfSpeech = 'noun';
        definition = meaning.substring(firstSpaceIndex + 1).trim();
      }
      // 特殊な表記をチェック
      else if (potentialPartOfSpeech.includes('〈') && potentialPartOfSpeech.includes('〉')) {
        const match = potentialPartOfSpeech.match(/〈([^〉]+)〉/);
        if (match) {
          partOfSpeech = match[1];
          definition = meaning.substring(firstSpaceIndex + 1).trim();
        }
      }
    }
    
    // 品詞が"C"の場合、"noun"に変換
    if (partOfSpeech === 'C') {
      partOfSpeech = 'noun';
    }
    // 品詞が"U"の場合、"noun"に変換
    else if (partOfSpeech === 'U') {
      partOfSpeech = 'noun';
    }
    
    // 品詞が動詞、名詞、形容詞、副詞でない場合、文脈から推測
    if (!['verb', 'noun', 'adjective', 'adverb', 'preposition', 'conjunction', 'pronoun', 'interjection'].includes(partOfSpeech)) {
      // 定義に特定のキーワードが含まれているかチェック
      if (definition.includes('動詞')) {
        partOfSpeech = 'verb';
      } else if (definition.includes('名詞')) {
        partOfSpeech = 'noun';
      } else if (definition.includes('形容詞')) {
        partOfSpeech = 'adjective';
      } else if (definition.includes('副詞')) {
        partOfSpeech = 'adverb';
      } else if (definition.includes('前置詞')) {
        partOfSpeech = 'preposition';
      } else if (definition.includes('接続詞')) {
        partOfSpeech = 'conjunction';
      } else if (definition.includes('代名詞')) {
        partOfSpeech = 'pronoun';
      }
    }

    // 例文を抽出（定義に含まれる可能性のある例文）
    let example = '';
    let exampleJa = '';
    
    // 定義内に"…"が含まれている場合は、それを例文として扱う
    if (definition.includes('…『')) {
      // 最初の"…"以降を例文として抽出
      const exampleMatch = definition.match(/…[『」]/);
      if (exampleMatch) {
        example = 'Example sentence using "' + exampleMatch[0].substring(1, exampleMatch[0].length - 1) + '"';
      }
    }

    parsedMeanings.push({
      partOfSpeech: partOfSpeech,
      definition: definition,
      example: example,
      definitionJa: '', // 日本語訳は後で追加
      exampleJa: exampleJa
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
  
  // テスト用に最初の30単語を使用
  const testWords = ngslWords.slice(0, 30);
  
  // 結果を格納する配列
  const dictionaryData = [];
  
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
  const outputPath = path.join(__dirname, '../data/ngsl-dictionary-complete.json');
  fs.writeFileSync(outputPath, JSON.stringify(dictionaryData, null, 2));
  console.log(`Saved complete dictionary data to ${outputPath}`);
  
  // 統計情報を表示
  console.log('\n📊 Statistics:');
  console.log(`- Total NGSL words processed: ${testWords.length}`);
  console.log(`- Words found in EJDict: ${dictionaryData.length}`);
  console.log(`- Success rate: ${((dictionaryData.length / testWords.length) * 100).toFixed(2)}%`);
  
  // 品詞ごとの統計を表示
  const posStats = {};
  dictionaryData.forEach(wordData => {
    wordData.meanings.forEach(meaning => {
      if (!posStats[meaning.partOfSpeech]) {
        posStats[meaning.partOfSpeech] = 0;
      }
      posStats[meaning.partOfSpeech]++;
    });
  });
  
  console.log('\n📊 Part of Speech Statistics:');
  Object.keys(posStats).sort().forEach(pos => {
    console.log(`- ${pos}: ${posStats[pos]}`);
  });
}

// スクリプトを実行
main();