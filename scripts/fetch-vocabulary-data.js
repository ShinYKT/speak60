const fs = require('fs');

// Free Dictionary API を使って単語データを取得
const DICTIONARY_API_BASE = 'https://api.dictionaryapi.dev/api/v2/entries/en';

// 初心者向けの基本単語リスト
const basicWords = [
  'hello', 'world', 'good', 'morning', 'night', 'water', 'food', 'house', 'car', 'book',
  'happy', 'sad', 'big', 'small', 'hot', 'cold', 'fast', 'slow', 'easy', 'hard',
  'love', 'hate', 'work', 'play', 'study', 'sleep', 'eat', 'drink', 'walk', 'run',
  'friend', 'family', 'school', 'teacher', 'student', 'money', 'time', 'today', 'tomorrow', 'yesterday',
  'beautiful', 'ugly', 'strong', 'weak', 'smart', 'stupid', 'rich', 'poor', 'young', 'old'
];

async function fetchWordData(word) {
  try {
    console.log(`Fetching data for: ${word}`);
    const response = await fetch(`${DICTIONARY_API_BASE}/${word}`);
    
    if (!response.ok) {
      console.error(`Failed to fetch ${word}: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    const entry = data[0];
    const primaryMeaning = entry.meanings[0];
    const primaryDefinition = primaryMeaning?.definitions[0];
    
    if (!primaryDefinition) {
      console.error(`No definition found for ${word}`);
      return null;
    }
    
    // Find the first available audio URL
    const audioUrl = entry.phonetics.find(p => p.audio)?.audio;
    
    // Get phonetic text
    const phoneticWithAudio = entry.phonetics.find(p => p.audio && p.text);
    const phonetic = phoneticWithAudio?.text || entry.phonetic || entry.phonetics[0]?.text;
    
    return {
      id: `word_${word}`,
      word: entry.word,
      phonetic,
      audioUrl,
      partOfSpeech: primaryMeaning.partOfSpeech,
      definition: primaryDefinition.definition,
      example: primaryDefinition.example,
      synonyms: [...new Set([
        ...primaryDefinition.synonyms || [],
        ...primaryMeaning.synonyms || []
      ])].slice(0, 5),
      antonyms: [...new Set([
        ...primaryDefinition.antonyms || [],
        ...primaryMeaning.antonyms || []
      ])].slice(0, 5),
      allMeanings: entry.meanings.map(meaning => ({
        partOfSpeech: meaning.partOfSpeech,
        definitions: meaning.definitions.slice(0, 3).map(def => ({
          definition: def.definition,
          example: def.example
        }))
      })),
      difficulty: getDifficulty(word),
      category: getCategory(word)
    };
  } catch (error) {
    console.error(`Error fetching ${word}:`, error.message);
    return null;
  }
}

function getDifficulty(word) {
  const easyWords = ['hello', 'good', 'big', 'hot', 'eat', 'run', 'love', 'work', 'happy', 'water'];
  const mediumWords = ['beautiful', 'teacher', 'student', 'tomorrow', 'yesterday', 'family', 'friend'];
  
  if (easyWords.includes(word)) return 'easy';
  if (mediumWords.includes(word)) return 'medium';
  return 'basic';
}

function getCategory(word) {
  const emotions = ['happy', 'sad', 'love', 'hate'];
  const descriptions = ['beautiful', 'ugly', 'big', 'small', 'hot', 'cold', 'fast', 'slow', 'easy', 'hard'];
  const actions = ['work', 'play', 'study', 'sleep', 'eat', 'drink', 'walk', 'run'];
  const people = ['friend', 'family', 'teacher', 'student'];
  const things = ['house', 'car', 'book', 'water', 'food', 'money', 'school'];
  const time = ['time', 'today', 'tomorrow', 'yesterday', 'morning', 'night'];
  
  if (emotions.includes(word)) return 'emotions';
  if (descriptions.includes(word)) return 'descriptions';
  if (actions.includes(word)) return 'actions';
  if (people.includes(word)) return 'people';
  if (things.includes(word)) return 'things';
  if (time.includes(word)) return 'time';
  return 'basic';
}

async function fetchAllWords() {
  console.log('Starting to fetch vocabulary data...');
  const wordData = [];
  
  for (const word of basicWords) {
    const data = await fetchWordData(word);
    if (data) {
      wordData.push(data);
    }
    // Rate limiting - wait 100ms between requests
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log(`Successfully fetched ${wordData.length} words`);
  
  // Save to data file
  const outputPath = './data/vocabulary-words.json';
  fs.writeFileSync(outputPath, JSON.stringify(wordData, null, 2));
  console.log(`Saved vocabulary data to ${outputPath}`);
  
  // Create summary
  const summary = {
    totalWords: wordData.length,
    categories: {},
    difficulties: {},
    withAudio: wordData.filter(w => w.audioUrl).length,
    withExamples: wordData.filter(w => w.example).length
  };
  
  wordData.forEach(word => {
    summary.categories[word.category] = (summary.categories[word.category] || 0) + 1;
    summary.difficulties[word.difficulty] = (summary.difficulties[word.difficulty] || 0) + 1;
  });
  
  console.log('\nSummary:');
  console.log(JSON.stringify(summary, null, 2));
}

// Run the script
fetchAllWords().catch(console.error);