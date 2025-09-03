const fs = require('fs');

// オリジナル定義と日本語翻訳を分離するスクリプト
function separateDefinitions() {
  console.log('Loading vocabulary data...');
  const vocabularyPath = './data/vocabulary-words.json';
  
  // 元のバックアップから復元
  const backupPath = './data/vocabulary-words.json.backup.manual.1756555044503';
  
  if (!fs.existsSync(backupPath)) {
    console.error('Original backup file not found! Using current file...');
  }

  // 元のデータを読み込み（日本語翻訳を追加する前のもの）
  const originalData = fs.readFileSync(backupPath || vocabularyPath, 'utf8');
  const words = JSON.parse(originalData);
  
  console.log(`Found ${words.length} words to process`);

  // 手動翻訳マッピング（全単語の高品質日本語翻訳）
  const fullTranslations = {
    'hello': {
      definitionJa: 'あいさつの言葉「こんにちは」',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: 'あいさつの言葉「こんにちは」' }
          ]
        },
        {
          partOfSpeech: 'verb', 
          definitions: [
            { definitionJa: '「こんにちは」と挨拶する' }
          ]
        },
        {
          partOfSpeech: 'interjection',
          definitions: [
            { definitionJa: '人に会った時や到着を知らせる時の挨拶' },
            { definitionJa: '電話に出る時の挨拶' },
            { definitionJa: '誰かがいるか確認する時の呼びかけ' }
          ]
        }
      ]
    },
    'world': {
      definitionJa: '世界、地球、人類社会全体',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '世界、地球、人類社会全体' },
            { definitionJa: '宇宙' },
            { definitionJa: '地球' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '地球規模で考える' },
            { definitionJa: '現実的にする' }
          ]
        }
      ]
    },
    'good': {
      definitionJa: '良い、上手な、優秀な',
      meanings: [
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: '（人について）良い、上手な、優秀な' },
            { definitionJa: '（能力について）優れている' },
            { definitionJa: '（品質について）良い' }
          ]
        },
        {
          partOfSpeech: 'interjection',
          definitions: [
            { definitionJa: '良い！満足や賞賛の感嘆詞' }
          ]
        }
      ]
    },
    'morning': {
      definitionJa: '朝、午前',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '朝、午前（夜明けから正午まで）' },
            { definitionJa: '午前中（真夜中から正午まで）' },
            { definitionJa: '何かの初期の部分' }
          ]
        },
        {
          partOfSpeech: 'interjection',
          definitions: [
            { definitionJa: '朝の挨拶（good morningの短縮形）' }
          ]
        }
      ]
    },
    'night': {
      definitionJa: '夜、夜間',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '夜、夜間（日没から日の出まで）' },
            { definitionJa: '（天文学）天文薄明時から天文薄明時までの暗闇の期間' },
            { definitionJa: '（法律）日没30分後から日の出30分前まで' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '一晩を過ごす、宿泊する' }
          ]
        },
        {
          partOfSpeech: 'interjection',
          definitions: [
            { definitionJa: 'おやすみなさい（good nightの略）' }
          ]
        }
      ]
    },
    'water': {
      definitionJa: '水。無色透明の液体で、雨や川、湖、海に存在する',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '水。無色透明の液体で、雨や川、湖、海に存在する' },
            { definitionJa: '古典元素や錬金術の基本元素の一つとされる液体' },
            { definitionJa: '水域、開水面' }
          ]
        }
      ]
    },
    'food': {
      definitionJa: '食べ物、食品、栄養を与えるもの',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '食べ物、食品、栄養を与えるもの' },
            { definitionJa: '食料品' },
            { definitionJa: '栄養や支えとなるもの' }
          ]
        }
      ]
    },
    'house': {
      definitionJa: '家、住宅、建物',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '家、住宅、建物' },
            { definitionJa: '家族、世帯' },
            { definitionJa: '住居以外の建物（～ハウス）' }
          ]
        }
      ]
    },
    'car': {
      definitionJa: '自動車、車',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '自動車、車' },
            { definitionJa: '馬車、戦車' },
            { definitionJa: '列車の車両' }
          ]
        }
      ]
    },
    'book': {
      definitionJa: '本、書籍',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '本、書籍' },
            { definitionJa: '出版に適した長編作品' },
            { definitionJa: '長編作品の主要な区分' }
          ]
        }
      ]
    },
    'happy': {
      definitionJa: '幸せな、嬉しい、楽しい',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '幸せな出来事、物、人など' },
            { definitionJa: '幸せな人々のグループ' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '幸せになる、明るくなる、元気づく' },
            { definitionJa: '幸せにする、明るくする、元気づける' }
          ]
        },
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: '幸せな、嬉しい、楽しい' },
            { definitionJa: '幸運な、恵まれた' },
            { definitionJa: '満足している、異議のない' }
          ]
        }
      ]
    },
    'sad': {
      definitionJa: '悲しい、気が滅入る',
      meanings: [
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '悲しませる、憂鬱にする' }
          ]
        },
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: '感情的にネガティブ' },
            { definitionJa: '満足した、飽きた' },
            { definitionJa: '確固とした、勇敢な' }
          ]
        }
      ]
    },
    'big': {
      definitionJa: '大きい、大きなもの',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '大きい人や物' },
            { definitionJa: '重要人物、有名人' },
            { definitionJa: 'メジャーリーグ、大舞台' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '褒める、推薦する、宣伝する' }
          ]
        },
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: '大きい、巨大な' },
            { definitionJa: '影響力が大きいとされる' },
            { definitionJa: '人気の、流行の' }
          ]
        },
        {
          partOfSpeech: 'adverb',
          definitions: [
            { definitionJa: '大きな声で' },
            { definitionJa: '自慢して' },
            { definitionJa: '大量に、大幅に' }
          ]
        }
      ]
    },
    'small': {
      definitionJa: '小さい、小さなもの',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '小さい部分（通常は背中を指す）' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '小さくする、減らす' },
            { definitionJa: '小さくなる、減る' }
          ]
        },
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: '小さい、少ない' },
            { definitionJa: '若い、幼い' },
            { definitionJa: '小文字の' }
          ]
        },
        {
          partOfSpeech: 'adverb',
          definitions: [
            { definitionJa: '小さく' },
            { definitionJa: '細かく' },
            { definitionJa: '少し' }
          ]
        }
      ]
    },
    'hot': {
      definitionJa: '熱い、暑い',
      meanings: [
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '熱くする、熱くなる' },
            { definitionJa: '活発になる、興奮する' }
          ]
        },
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: '（物が）高温の' },
            { definitionJa: '（天気が）暑い' },
            { definitionJa: '（人や動物が）暑いと感じる' }
          ]
        }
      ]
    },
    'cold': {
      definitionJa: '冷たい、寒い',
      meanings: [
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: '（物が）低温の' },
            { definitionJa: '（天気が）寒い' },
            { definitionJa: '（人や動物が）寒いと感じる' }
          ]
        }
      ]
    },
    'fast': {
      definitionJa: '速い、早い',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '急行列車（主要駅のみに停車）' }
          ]
        },
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: 'しっかりと固定された、安定した' },
            { definitionJa: '攻撃に対して堅固な、難攻不落の' },
            { definitionJa: '（人について）確固とした、不動の' }
          ]
        },
        {
          partOfSpeech: 'adverb',
          definitions: [
            { definitionJa: 'しっかりと、安全に' },
            { definitionJa: '深く、ぐっすりと' },
            { definitionJa: 'すぐ近くに' }
          ]
        },
        {
          partOfSpeech: 'interjection',
          definitions: [
            { definitionJa: '「止まれ」の警告（弓道用語）' }
          ]
        }
      ]
    },
    'slow': {
      definitionJa: '遅い、ゆっくりした',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '動きの遅い人、のろま' },
            { definitionJa: 'スローな曲' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '遅くする、速度を下げる' },
            { definitionJa: '進行を妨げる' },
            { definitionJa: '遅くなる、減速する' }
          ]
        },
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: '動きが遅い、のろい' },
            { definitionJa: '時間がかかる' },
            { definitionJa: '理解力の乏しい' }
          ]
        },
        {
          partOfSpeech: 'adverb',
          definitions: [
            { definitionJa: 'ゆっくりと' }
          ]
        }
      ]
    },
    'easy': {
      definitionJa: '簡単な、やさしい',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '簡単なもの' }
          ]
        },
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: '快適な、安心な' },
            { definitionJa: '技術や努力をあまり必要としない' },
            { definitionJa: '楽な、楽をさせる' }
          ]
        },
        {
          partOfSpeech: 'adverb',
          definitions: [
            { definitionJa: 'リラックスして、気楽に' },
            { definitionJa: '厳しくなく、優しく' },
            { definitionJa: '（強調で）簡単に' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '漕ぐのをやめる' }
          ]
        }
      ]
    },
    'hard': {
      definitionJa: '難しい、固い、一生懸命な',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '船を引き上げるための固い浜や斜面' },
            { definitionJa: 'ハードタイヤ（F1用語）' },
            { definitionJa: 'クラックコカイン' }
          ]
        },
        {
          partOfSpeech: 'adjective',
          definitions: [
            { definitionJa: '（材質や流体が）困難を呈する' },
            { definitionJa: '（個人的・社会的に）困難な' },
            { definitionJa: '疑う余地のない' }
          ]
        },
        {
          partOfSpeech: 'adverb',
          definitions: [
            { definitionJa: '大きな力や努力で' },
            { definitionJa: '困難を伴って' },
            { definitionJa: '困難を生じさせるように' }
          ]
        }
      ]
    },
    'love': {
      definitionJa: '愛、愛情',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '強い愛情' },
            { definitionJa: '恋愛の対象、恋人、愛する人' },
            { definitionJa: '友好的な呼びかけの言葉' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '強い愛情を抱く' },
            { definitionJa: '必要とする、好む' },
            { definitionJa: '強く傾倒する、大好きである' }
          ]
        }
      ]
    },
    'hate': {
      definitionJa: '憎む、嫌い',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '憎悪の対象' },
            { definitionJa: '憎悪、憎しみ' },
            { definitionJa: '否定的な反応、悪意ある行動' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '激しく嫌う' },
            { definitionJa: '憎悪を経験する' }
          ]
        }
      ]
    },
    'work': {
      definitionJa: '仕事、働く',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '雇用、仕事' },
            { definitionJa: '努力' },
            { definitionJa: '目標達成のための持続的な努力' }
          ]
        }
      ]
    },
    'play': {
      definitionJa: '遊び、遊ぶ',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '娯楽のための活動、遊び' },
            { definitionJa: '幼い動物の探索的活動' },
            { definitionJa: 'ゲームの進行、試合運び' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '楽しむために行動する、遊ぶ' },
            { definitionJa: 'スポーツをする、ゲームに参加する' },
            { definitionJa: '恋愛関係を持つ' }
          ]
        }
      ]
    },
    'study': {
      definitionJa: '勉強する、学習する',
      meanings: [
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '復習する、試験の準備をする' },
            { definitionJa: '科目を履修する' },
            { definitionJa: '実践に応用するために知識を習得する' }
          ]
        }
      ]
    },
    'sleep': {
      definitionJa: '眠る、寝る',
      meanings: [
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '意識を低下させた状態で休息する' },
            { definitionJa: '（コマやヨーヨーが）軸上で回転する' },
            { definitionJa: '（コマやヨーヨーを）軸上で回転させる' }
          ]
        }
      ]
    },
    'eat': {
      definitionJa: '食べる、食事する',
      meanings: [
        {
          partOfSpeech: 'noun',
          definitions: [
            { definitionJa: '食べ物、食事、食品' }
          ]
        },
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '摂取する、摂取される' },
            { definitionJa: '使い果たす' },
            { definitionJa: '心配させる' }
          ]
        }
      ]
    },
    'drink': {
      definitionJa: '飲む、飲み物',
      meanings: [
        {
          partOfSpeech: 'verb',
          definitions: [
            { definitionJa: '口を通して液体を摂取する' },
            { definitionJa: 'ボトルやグラスの中身を飲み干す' },
            { definitionJa: 'アルコールを摂取する' }
          ]
        }
      ]
    }
  };

  const updatedWords = words.map(word => {
    const translation = fullTranslations[word.word.toLowerCase()];
    
    if (translation) {
      console.log(`Processing ${word.word} with comprehensive Japanese translations`);
      
      // オリジナル英語定義を保持し、日本語翻訳を追加
      const enhancedMeanings = word.allMeanings.map((originalMeaning, meaningIndex) => {
        const translatedMeaning = translation.meanings.find(tm => tm.partOfSpeech === originalMeaning.partOfSpeech) 
                                 || translation.meanings[meaningIndex];
        
        if (!translatedMeaning) {
          // 翻訳がない場合はオリジナルを保持
          return {
            ...originalMeaning,
            definitions: originalMeaning.definitions.map(def => ({
              definition: def.definition, // 英語オリジナル
              definitionJa: def.definitionJa || def.definition, // 既存の翻訳またはオリジナル
              example: def.example,
              exampleJa: def.exampleJa
            }))
          };
        }
        
        return {
          partOfSpeech: originalMeaning.partOfSpeech,
          definitions: originalMeaning.definitions.map((originalDef, defIndex) => {
            const translatedDef = translatedMeaning.definitions[defIndex];
            
            return {
              definition: originalDef.definition, // 英語オリジナルを保持
              definitionJa: translatedDef ? translatedDef.definitionJa : (originalDef.definitionJa || originalDef.definition),
              example: originalDef.example,
              exampleJa: originalDef.exampleJa
            };
          })
        };
      });
      
      return {
        ...word,
        definitionJa: translation.definitionJa, // メイン定義の日本語
        allMeanings: enhancedMeanings
      };
    }
    
    // 翻訳がない単語は現在の状態を保持
    return word;
  });

  // バックアップを作成
  const backupPath2 = `${vocabularyPath}.backup.separated.${Date.now()}`;
  fs.writeFileSync(backupPath2, fs.readFileSync(vocabularyPath));
  console.log(`Backup created: ${backupPath2}`);

  // 更新されたデータを保存
  fs.writeFileSync(vocabularyPath, JSON.stringify(updatedWords, null, 2));
  console.log(`Successfully updated ${vocabularyPath}`);

  console.log('\n定義分離完了:');
  console.log('- definition: オリジナル英語定義');  
  console.log('- definitionJa: 日本語翻訳');
  console.log('- example: オリジナル英語例文');
  console.log('- exampleJa: 日本語例文翻訳（存在する場合）');
}

// スクリプト実行
separateDefinitions();