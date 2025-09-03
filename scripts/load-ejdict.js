const fs = require('fs');
const path = require('path');

// ejdic-handのJSONデータを読み込む
function loadEJDict() {
  try {
    const dictPath = path.join(__dirname, '../data/ejdic-hand-json/ejdict.json');
    const fileContent = fs.readFileSync(dictPath, 'utf-8');
    const dictData = JSON.parse(fileContent);
    
    return dictData;
  } catch (error) {
    console.error('Error loading EJDict data:', error);
    return {};
  }
}

// EJDictデータを取得
const ejdict = loadEJDict();
console.log(`Loaded EJDict with ${Object.keys(ejdict).length} entries`);

// EJDictデータをJSONファイルとして保存（テスト用）
const outputPath = path.join(__dirname, '../data/ejdict-data.json');
fs.writeFileSync(outputPath, JSON.stringify(ejdict, null, 2));
console.log(`Saved EJDict data to ${outputPath}`);