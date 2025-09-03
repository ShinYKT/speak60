const fs = require('fs');

// より包括的な英語例文に対する日本語翻訳
const completeExampleTranslations = {
  // hello examples
  'Hello, everyone.': 'みなさん、こんにちは。',
  'Hello? How may I help you?': 'はい、どのようなご用件でしょうか？',
  'Hello? Is anyone there?': 'もしもし？どなたかいらっしゃいますか？',
  
  // world examples  
  'There will always be lovers, till the world\'s end.': '世界が終わるまで恋人たちは存在し続けるでしょう。',
  'People are dying of starvation all over the world.': '世界中で人々が飢餓で亡くなっています。',
  
  // good examples
  'Good! I can leave now.': 'よし！もう帰れます。',
  
  // morning examples
  'I\'ll see you tomorrow morning.': '明日の朝お会いしましょう。',
  
  // night examples
  'How do you sleep at night when you attack your kids like that!?': 'そんなふうに子どもたちを攻撃して、どうやって夜眠れるのですか？',
  'Night, y\'all! Thanks for a great evening!': 'みなさんおやすみ！素晴らしい夜をありがとう！',
  
  // water examples
  'By the action of electricity, the water was resolved into its two parts, oxygen and hydrogen.': '電気の作用により、水は酸素と水素の2つの成分に分解されました。',
  'And God said, Let the waters under the heaven be gathered together unto one place, and let the dry land appear: and it was so.': '神は言われた。「天の下の水は一つ所に集まり、乾いた地が現れよ。」そのようになった。',
  'The boat was found within the territorial waters.': 'その船は領海内で発見されました。',
  
  // food examples
  'The innkeeper brought them food and drink.': '宿の主人は彼らに食事と飲み物を持ってきました。',
  'Mozart and Bach are food for my soul.': 'モーツァルトとバッハは私の魂の糧です。',
  
  // house examples
  'This is my house and my family\'s ancestral home.': 'これは私の家で、家族の先祖代々の家です。',
  'On arriving at the zoo, we immediately headed for the monkey house.': '動物園に着くとすぐにサル舎に向かいました。',
  
  // car examples
  'She drove her car to the mall.': '彼女は車でモールに行きました。',
  'The conductor coupled the cars to the locomotive.': '車掌は車両を機関車に連結しました。',
  
  // book examples
  'He was frustrated because he couldn\'t find anything about dinosaurs in the book.': '本に恐竜について何も書かれていないので彼はイライラしました。',
  'I have three copies of his first book.': '彼の処女作を3冊持っています。',
  'Genesis is the first book of the Bible.': '創世記は聖書の最初の書です。',
  
  // happy examples
  'Music makes me feel happy.': '音楽を聴くと幸せな気持ちになります。',
  'Are you happy to pay me back by the end of the week?': '今週末までに返済していただけますか？',
  
  // big examples
  'Elephants are big animals, and they eat a lot.': '象は大きな動物で、たくさん食べます。',
  'Big Tech': 'ビッグテック',
  'That style is very big right now in Europe, especially among teenagers.': 'そのスタイルは今ヨーロッパで、特に10代の間で大変人気です。',
  'He\'s always talking big, but he never delivers.': '彼はいつも大きなことを言うが、実行しない。',
  'He won big betting on the croquet championship.': '彼はクロケット選手権で大勝ちしました。',
  
  // small examples
  'A small group.': '小さなグループ。',
  'Remember when the children were small?': '子どもたちが小さかった頃を覚えていますか？',
  
  // hot examples
  'He forgot that the frying pan was hot and burned his hand.': '彼はフライパンが熱いのを忘れて手を火傷しました。',
  'It is hotter in summer than in winter.': '夏は冬より暑いです。',
  'Aren\'t you hot with that thick coat on?': 'その厚いコートを着て暑くないですか？',
  
  // cold examples
  'A cold wind whistled through the trees.': '冷たい風が木々を通り抜けて音を立てました。',
  'The forecast is that it will be very cold today.': '今日はとても寒くなるという予報です。',
  'She was so cold she was shivering.': '彼女はとても寒くて震えていました。',
  
  // fast examples
  'That rope is dangerously loose. Make it fast!': 'そのロープは危険なほど緩んでいる。しっかり固定しろ！',
  'Hold this rope as fast as you can.': 'このロープをしっかりと握ってください。',
  'He is fast asleep.': '彼はぐっすり眠っています。',
  'Fast by the sturdy batsman the ball unheeded sped. / That ain\'t my style, said Casey. Strike one, the umpire said.': '頑丈な打者のそばを球は無視されて速く過ぎていった。「それは俺の流儀じゃない」とケーシーは言った。「ストライクワン」と審判は言った。',
  
  // slow examples
  'a slow train;  a slow computer': '各駅停車の電車；動作の遅いコンピュータ',
  'That clock is running slow.': 'その時計は遅れています。',
  
  // easy examples
  'Now that I know it\'s taken care of, I can rest easy at night.': 'もう大丈夫だとわかったので、夜安心して眠れます。',
  'It\'s often easy to wake up but hard to get up.': '目覚めるのは簡単だが、起き上がるのは難しい。',
  'Rich people live in easy circumstances.': 'お金持ちは楽な環境で生活している。',
  'After his illness, John decided to take it easy.': '病気の後、ジョンは無理をしないことにしました。',
  'Jane went easier on him after he broke his arm.': '彼が腕を骨折した後、ジェーンは彼に優しくなりました。',
  'This project will cost 15 million dollars, easy.': 'このプロジェクトは簡単に1500万ドルかかるでしょう。',
  
  // hard examples
  'hard evidence;  a hard requirement': '確実な証拠；厳格な要件',
  'At the intersection, bear hard left.': '交差点で左に急カーブしてください。',
  'His degree was hard earned.': '彼の学位は苦労して得たものでした。',
  
  // love examples
  'Hello love, how can I help you?': 'こんにちは、どのようにお手伝いしましょうか？',
  'I love my spouse.   I love you!': '配偶者を愛しています。あなたを愛しています！',
  'Mold loves moist, dark places.': 'カビは湿気があり暗い場所を好みます。',
  'I love walking barefoot on wet grass;  I\'d love to join the team;  I love what you\'ve done with your hair': '濡れた芝生を裸足で歩くのが大好き；チームに参加したい；あなたの髪型素敵ですね',
  
  // hate examples
  'One of my pet hates is traffic wardens.': '私が特に嫌いなのは交通監視員です。',
  'He gave me a look filled with pure hate.': '彼は純粋な憎悪に満ちた目で私を見ました。',
  'Do not fear; he who fears hates; he who hates kills. — attributed to Gandhi': '恐れてはいけない。恐れる者は憎み、憎む者は殺す。— ガンジーの言葉とされる',
  
  // work examples
  'We don\'t have much time. Let\'s get to work piling up those sandbags.': '時間があまりありません。土嚢を積み上げる作業を始めましょう。',
  
  // play examples
  'Children learn through play.': '子どもたちは遊びを通して学びます。',
  'This kind of play helps the young lion cubs develop their hunting skills.': 'この種の遊びは幼いライオンの子が狩りの技術を身につけるのに役立ちます。',
  'After the rain break, play resumed at 3 o\'clock.': '雨で中断した後、3時に試合が再開されました。',
  'They played long and hard.': '彼らは長時間一生懸命遊びました。',
  'He plays on three teams': '彼は3つのチームでプレーしています',
  
  // study examples
  'I need to study my biology notes.': '生物学のノートを勉強する必要があります。',
  'I study medicine at the university.': '大学で医学を学んでいます。',
  'Biologists study living things.': '生物学者は生き物を研究します。',
  
  // sleep examples
  'You should sleep 8 hours a day.': '1日8時間眠るべきです。',
  
  // eat examples
  'What\'s eating you?': '何を心配しているのですか？',
  
  // drink examples
  'He drank the water I gave him.': '彼は私があげた水を飲みました。',
  'Jack drank the whole bottle by himself.': 'ジャックは一人でボトルを全部飲み干しました。',
  'Everyone who is drinking is drinking, but not everyone who is drinking is drinking.': '飲んでいる人はみんな飲んでいるが、飲んでいる人すべてが飲酒しているわけではない。'
};

function translateAllExamples() {
  console.log('Loading vocabulary data...');
  const vocabularyPath = './data/vocabulary-words.json';
  
  if (!fs.existsSync(vocabularyPath)) {
    console.error('Vocabulary data file not found!');
    return;
  }

  const words = JSON.parse(fs.readFileSync(vocabularyPath, 'utf8'));
  console.log(`Found ${words.length} words to process`);

  let translatedCount = 0;
  let totalExamples = 0;
  let alreadyTranslatedCount = 0;

  const updatedWords = words.map(word => {
    console.log(`Processing ${word.word}...`);
    
    // Update main example
    if (word.example) {
      totalExamples++;
      if (word.exampleJa && word.exampleJa !== word.example) {
        alreadyTranslatedCount++;
        console.log(`  Main example already translated: "${word.exampleJa}"`);
      } else if (completeExampleTranslations[word.example]) {
        word.exampleJa = completeExampleTranslations[word.example];
        translatedCount++;
        console.log(`  Translated main example: "${word.example}" -> "${word.exampleJa}"`);
      } else {
        console.log(`  No translation found for main example: "${word.example}"`);
      }
    }
    
    // Update all meanings examples
    word.allMeanings.forEach((meaning, meaningIndex) => {
      meaning.definitions.forEach((def, defIndex) => {
        if (def.example) {
          totalExamples++;
          if (def.exampleJa && def.exampleJa !== def.example) {
            alreadyTranslatedCount++;
            console.log(`  Definition example already translated: "${def.exampleJa}"`);
          } else if (completeExampleTranslations[def.example]) {
            def.exampleJa = completeExampleTranslations[def.example];
            translatedCount++;
            console.log(`  Translated definition example: "${def.example}" -> "${def.exampleJa}"`);
          } else {
            console.log(`  No translation found for definition example: "${def.example}"`);
          }
        }
      });
    });
    
    return word;
  });

  // Create backup
  const backupPath = `${vocabularyPath}.backup.complete-examples.${Date.now()}`;
  fs.writeFileSync(backupPath, fs.readFileSync(vocabularyPath));
  console.log(`Backup created: ${backupPath}`);

  // Save updated data
  fs.writeFileSync(vocabularyPath, JSON.stringify(updatedWords, null, 2));
  console.log(`Successfully updated ${vocabularyPath}`);

  console.log(`\n包括的例文翻訳完了:`);
  console.log(`- 総例文数: ${totalExamples}`);
  console.log(`- 既に翻訳済み: ${alreadyTranslatedCount}`);
  console.log(`- 新規翻訳: ${translatedCount}`);
  console.log(`- 翻訳率: ${Math.round(((alreadyTranslatedCount + translatedCount) / totalExamples) * 100)}%`);
}

// Run script
translateAllExamples();