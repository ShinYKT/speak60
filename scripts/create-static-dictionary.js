const fs = require('fs');
const path = require('path');

// CSVファイルから単語リストを読み込む関数
function loadNGSLWords() {
  try {
    const csvPath = path.join(__dirname, '../data/NGSL_1.2_stats.csv');
    const fileContent = fs.readFileSync(csvPath, 'utf-8');
    
    const lines = fileContent.split('\n');
    const words = [];
    
    // ヘッダー行をスキップして単語を抽出
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const [lemma] = line.split(',');
      if (lemma) {
        words.push(lemma.toLowerCase().trim());
      }
    }
    
    return words;
  } catch (error) {
    console.error('Error loading NGSL data:', error);
    return [];
  }
}

// 単語リストを取得
const ngslWords = loadNGSLWords();
console.log(`Loaded ${ngslWords.length} NGSL words`);

// 単語リストをJSONファイルとして保存（テスト用）
const outputPath = path.join(__dirname, '../data/ngsl-words.json');
fs.writeFileSync(outputPath, JSON.stringify(ngslWords, null, 2));
console.log(`Saved NGSL words to ${outputPath}`);