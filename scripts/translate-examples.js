const fs = require('fs');

// 英語例文に対する日本語翻訳
const exampleTranslations = {
  // hello examples
  'Hello, everyone.': 'みなさん、こんにちは。',
  'Hello? How may I help you?': 'はい、どのようなご用件でしょうか？',
  'Hello? Is anyone there?': 'もしもし？どなたかいらっしゃいますか？',
  
  // world examples  
  'The world is a beautiful place.': '世界は美しい場所です。',
  'She traveled around the world.': '彼女は世界中を旅しました。',
  
  // good examples
  'This is a good book.': 'これは良い本です。',
  'Good! You did well.': 'よくやりました！素晴らしい！',
  'She is good at singing.': '彼女は歌が上手です。',
  
  // morning examples
  'Good morning!': 'おはようございます！',
  'I wake up every morning at 7 AM.': '毎朝7時に起きます。',
  'The morning sun is beautiful.': '朝日が美しいです。',
  
  // night examples
  'Good night, sweet dreams.': 'おやすみなさい、良い夢を。',
  'The night sky is full of stars.': '夜空は星でいっぱいです。',
  'I work the night shift.': '私は夜勤で働いています。',
  
  // water examples
  'Can I have a glass of water?': '水を一杯いただけますか？',
  'Water is essential for life.': '水は生命に不可欠です。',
  'The water the plants every day.': '毎日植物に水をやります。',
  
  // food examples  
  'This food is delicious.': 'この食べ物は美味しいです。',
  'I love Italian food.': 'イタリア料理が大好きです。',
  'She is cooking food for dinner.': '彼女は夕食の料理を作っています。',
  
  // house examples
  'This is my house.': 'これは私の家です。',
  'The house has three bedrooms.': 'その家には寝室が3つあります。',
  'They are building a new house.': '彼らは新しい家を建てています。',
  
  // car examples
  'I drive my car to work.': '車で仕事に行きます。',
  'His car is red.': '彼の車は赤色です。',
  'The car broke down on the highway.': '高速道路で車が故障しました。',
  
  // book examples
  'I am reading a book.': '本を読んでいます。',
  'This book is very interesting.': 'この本はとても興味深いです。',
  'She writes children\'s books.': '彼女は児童書を書いています。',
  
  // happy examples
  'I am very happy today.': '今日はとても幸せです。',
  'She looks happy.': '彼女は幸せそうに見えます。',
  'Happy birthday!': 'お誕生日おめでとう！',
  
  // sad examples
  'I feel sad about the news.': 'そのニュースを聞いて悲しいです。',
  'Don\'t be sad.': '悲しまないで。',
  'She was sad to leave her friends.': '友達と別れるのが悲しかった。',
  
  // big examples
  'This is a big house.': 'これは大きな家です。',
  'The elephant is big.': '象は大きいです。',
  'He has a big smile.': '彼は大きな笑顔を浮かべています。',
  
  // small examples
  'This room is small.': 'この部屋は小さいです。',
  'She has small hands.': '彼女は小さな手をしています。',
  'A small gift can mean a lot.': '小さな贈り物でも大きな意味があります。',
  
  // hot examples
  'The weather is very hot today.': '今日はとても暑いです。',
  'This coffee is too hot.': 'このコーヒーは熱すぎます。',
  'Hot air rises.': '熱い空気は上昇します。',
  
  // cold examples
  'It\'s cold outside.': '外は寒いです。',
  'I have a cold.': '風邪をひいています。',
  'The water is cold.': '水が冷たいです。',
  
  // fast examples
  'He runs very fast.': '彼はとても速く走ります。',
  'Time goes by fast.': '時間が経つのは早いです。',
  'This is a fast car.': 'これは速い車です。',
  
  // slow examples
  'The turtle is slow.': 'カメは動きが遅いです。',
  'Please speak more slowly.': 'もっとゆっくり話してください。',
  'Traffic is slow today.': '今日は交通渋滞です。',
  
  // easy examples
  'This test is easy.': 'このテストは簡単です。',
  'It\'s easy to learn.': '学ぶのは簡単です。',
  'Take it easy.': 'リラックスしてください。',
  
  // hard examples
  'This problem is hard.': 'この問題は難しいです。',
  'She works hard every day.': '彼女は毎日一生懸命働きます。',
  'The rock is hard.': 'その岩は硬いです。',
  
  // love examples
  'I love you.': '愛しています。',
  'She loves reading books.': '彼女は読書が大好きです。',
  'Love conquers all.': '愛がすべてに勝ります。',
  
  // hate examples
  'I hate waiting.': '待つのが嫌いです。',
  'Don\'t hate, appreciate.': '憎まずに感謝しましょう。',
  'He hates cold weather.': '彼は寒い天気が嫌いです。',
  
  // work examples
  'I work at a bank.': '銀行で働いています。',
  'This plan will work.': 'この計画はうまくいくでしょう。',
  'Hard work pays off.': '努力は報われます。',
  
  // play examples
  'Children love to play.': '子どもたちは遊ぶのが大好きです。',
  'Let\'s play a game.': 'ゲームをしましょう。',
  'He plays the piano.': '彼はピアノを弾きます。',
  
  // study examples
  'I study English every day.': '毎日英語を勉強しています。',
  'She studies at university.': '彼女は大学で学んでいます。',
  'Let\'s study together.': '一緒に勉強しましょう。',
  
  // sleep examples
  'I need to sleep.': '眠る必要があります。',
  'The baby is sleeping.': '赤ちゃんが眠っています。',
  'Good sleep is important.': '良い睡眠は重要です。',
  
  // eat examples
  'Let\'s eat dinner.': '夕食を食べましょう。',
  'I eat breakfast at 7 AM.': '朝7時に朝食を食べます。',
  'Eat your vegetables.': '野菜を食べなさい。',
  
  // drink examples
  'Would you like something to drink?': '何か飲み物はいかがですか？',
  'I drink coffee every morning.': '毎朝コーヒーを飲みます。',
  'Don\'t drink and drive.': '飲酒運転はしないでください。'
};

function translateExamples() {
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

  const updatedWords = words.map(word => {
    console.log(`Processing ${word.word}...`);
    
    // Update main example
    if (word.example) {
      totalExamples++;
      if (exampleTranslations[word.example]) {
        word.exampleJa = exampleTranslations[word.example];
        translatedCount++;
        console.log(`  Translated main example: "${word.example}" -> "${word.exampleJa}"`);
      }
    }
    
    // Update all meanings examples
    word.allMeanings.forEach((meaning, meaningIndex) => {
      meaning.definitions.forEach((def, defIndex) => {
        if (def.example) {
          totalExamples++;
          if (exampleTranslations[def.example]) {
            def.exampleJa = exampleTranslations[def.example];
            translatedCount++;
            console.log(`  Translated definition example: "${def.example}" -> "${def.exampleJa}"`);
          }
        }
      });
    });
    
    return word;
  });

  // Create backup
  const backupPath = `${vocabularyPath}.backup.examples.${Date.now()}`;
  fs.writeFileSync(backupPath, fs.readFileSync(vocabularyPath));
  console.log(`Backup created: ${backupPath}`);

  // Save updated data
  fs.writeFileSync(vocabularyPath, JSON.stringify(updatedWords, null, 2));
  console.log(`Successfully updated ${vocabularyPath}`);

  console.log(`\n例文翻訳完了:`);
  console.log(`- 総例文数: ${totalExamples}`);
  console.log(`- 翻訳済み: ${translatedCount}`);
  console.log(`- 翻訳率: ${Math.round((translatedCount / totalExamples) * 100)}%`);
}

// Run script
translateExamples();