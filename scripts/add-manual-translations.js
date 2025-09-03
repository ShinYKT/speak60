const fs = require('fs');

// 手動翻訳マッピング
const manualTranslations = {
  // メイン定義の翻訳
  'hello': {
    definition: '"Hello!" or an equivalent greeting.',
    definitionJa: 'あいさつの言葉「こんにちは」'
  },
  'world': {
    definition: '(with "the") Human collective existence; existence in general.',
    definitionJa: '世界、地球、人類社会全体'
  },
  'good': {
    definition: '(of people)',
    definitionJa: '良い、上手な、優秀な'
  },
  'morning': {
    definition: 'The part of the day from dawn to noon.',
    definitionJa: '朝、午前'
  },
  'night': {
    definition: 'The period between sunset and sunrise, when a location faces far away from the sun, thus when the sky is dark.',
    definitionJa: '夜、夜間'
  },
  'water': {
    definition: 'A substance (of molecular formula H₂O) found at room temperature and pressure as a clear liquid; it is present naturally as rain, and found in rivers, lakes and seas; its solid form is ice and its gaseous form is steam.',
    definitionJa: '水。無色透明の液体で、雨や川、湖、海に存在する'
  },
  'food': {
    definition: 'Any solid substance that can be consumed by living organisms, especially by eating, in order to sustain life.',
    definitionJa: '食べ物、食品、栄養を与えるもの'
  },
  'house': {
    definition: 'A structure built or serving as an abode of human beings.',
    definitionJa: '家、住宅、建物'
  },
  'car': {
    definition: 'A wheeled vehicle that moves independently, with at least three wheels, powered mechanically, steered by a driver and mostly for personal transportation.',
    definitionJa: '自動車、車'
  },
  'book': {
    definition: 'A collection of sheets of paper bound together to hinge at one edge, containing printed or written material, pictures, etc.',
    definitionJa: '本、書籍'
  },
  'happy': {
    definition: 'A happy event, thing, person, etc.',
    definitionJa: '幸せな、嬉しい、楽しい'
  },
  'sad': {
    definition: 'To make melancholy; to sadden or grieve (someone).',
    definitionJa: '悲しい、気が滅入る'
  },
  'big': {
    definition: 'Someone or something that is large in stature',
    definitionJa: '大きい、大きなもの'
  },
  'small': {
    definition: 'Any part of something that is smaller or slimmer than the rest, now usually with anatomical reference to the back.',
    definitionJa: '小さい、小さなもの'
  },
  'hot': {
    definition: '(with up) To heat; to make or become hot.',
    definitionJa: '熱い、暑い'
  },
  'cold': {
    definition: '(of a thing) Having a low temperature.',
    definitionJa: '冷たい、寒い'
  },
  'fast': {
    definition: 'A train that calls at only some stations it passes between its origin and destination, typically just the principal stations',
    definitionJa: '速い、早い'
  },
  'slow': {
    definition: 'Someone who is slow; a sluggard.',
    definitionJa: '遅い、ゆっくりした'
  },
  'easy': {
    definition: 'Something that is easy',
    definitionJa: '簡単な、やさしい'
  },
  'hard': {
    definition: 'A firm or paved beach or slope convenient for hauling vessels out of the water.',
    definitionJa: '難しい、固い、一生懸命な'
  },
  'love': {
    definition: 'Strong affection.',
    definitionJa: '愛、愛情'
  },
  'hate': {
    definition: 'An object of hatred.',
    definitionJa: '憎む、嫌い'
  },
  'work': {
    definition: '(heading) Employment.',
    definitionJa: '仕事、働く'
  },
  'play': {
    definition: 'Activity for amusement only, especially among the young.',
    definitionJa: '遊び、遊ぶ'
  },
  'study': {
    definition: '(usually academic) To review materials already learned in order to make sure one does not forget them, usually in preparation for an examination.',
    definitionJa: '勉強する、学習する'
  },
  'sleep': {
    definition: 'To rest in a state of reduced consciousness.',
    definitionJa: '眠る、寝る'
  },
  'eat': {
    definition: 'Something to be eaten; a meal; a food item.',
    definitionJa: '食べる、食事する'
  },
  'drink': {
    definition: 'To consume (a liquid) through the mouth.',
    definitionJa: '飲む、飲み物'
  }
};

function addManualTranslations() {
  console.log('Loading vocabulary data...');
  const vocabularyPath = './data/vocabulary-words.json';
  
  if (!fs.existsSync(vocabularyPath)) {
    console.error('Vocabulary data file not found!');
    return;
  }

  const words = JSON.parse(fs.readFileSync(vocabularyPath, 'utf8'));
  console.log(`Found ${words.length} words to update`);

  const updatedWords = words.map(word => {
    const translation = manualTranslations[word.word.toLowerCase()];
    
    if (translation) {
      console.log(`Updating ${word.word}: "${word.definition}" → "${translation.definitionJa}"`);
      
      return {
        ...word,
        definitionJa: translation.definitionJa,
        // 簡単な例文翻訳も追加
        exampleJa: word.example ? word.example : undefined,
        // 全ての意味の最初の定義も更新
        allMeanings: word.allMeanings.map(meaning => ({
          ...meaning,
          definitions: meaning.definitions.map((def, index) => ({
            ...def,
            definitionJa: index === 0 && def.definition === word.definition 
              ? translation.definitionJa 
              : def.definition, // 他の定義は英語のまま
            exampleJa: def.example || undefined
          }))
        }))
      };
    }
    
    return word;
  });

  // バックアップを作成
  const backupPath = `${vocabularyPath}.backup.manual.${Date.now()}`;
  fs.writeFileSync(backupPath, fs.readFileSync(vocabularyPath));
  console.log(`Backup created: ${backupPath}`);

  // 更新されたデータを保存
  fs.writeFileSync(vocabularyPath, JSON.stringify(updatedWords, null, 2));
  console.log(`Successfully updated ${vocabularyPath}`);

  // 統計を表示
  const withTranslations = updatedWords.filter(w => w.definitionJa && w.definitionJa !== w.definition);
  console.log(`\nSummary:`);
  console.log(`- Total words: ${updatedWords.length}`);
  console.log(`- Successfully translated: ${withTranslations.length}`);
  console.log(`- Translation rate: ${((withTranslations.length / updatedWords.length) * 100).toFixed(1)}%`);
}

// スクリプト実行
addManualTranslations();