#!/usr/bin/env node

/**
 * Generate 365 Days English Learning Phrases
 * Creates a full year curriculum with progressive difficulty
 */

const fs = require('fs');
const path = require('path');

// Voice mapping for categories (random selection from pairs)
const VOICE_MAPPING = {
  'greeting': ['nova', 'shimmer'],
  'farewell': ['nova', 'shimmer'],
  'social': ['fable', 'shimmer'],
  'introduction': ['nova', 'echo'],
  'language': ['echo', 'fable'],
  'work': ['echo', 'onyx'],
  'career': ['echo', 'onyx'],
  'health': ['shimmer', 'fable'],
  'food': ['nova', 'shimmer'],
  'entertainment': ['shimmer', 'fable'],
  'shopping': ['echo', 'nova'],
  'money': ['echo', 'onyx'],
  'location': ['nova', 'echo'],
  'time': ['echo', 'nova'],
  'technology': ['echo', 'shimmer'],
  'digital': ['shimmer', 'echo'],
  'feeling': ['fable', 'nova'],
  'response': ['nova', 'echo'],
  'request': ['nova', 'echo'],
  'offer': ['fable', 'shimmer'],
  'apology': ['nova', 'echo'],
  'attention': ['shimmer', 'echo'],
  'general': ['nova', 'echo'],
  'education': ['echo', 'fable'],
  'transportation': ['shimmer', 'echo'],
  'environment': ['fable', 'nova'],
  'family': ['nova', 'shimmer'],
  'home': ['nova', 'shimmer'],
  'weather': ['shimmer', 'echo'],
  'hobby': ['fable', 'shimmer'],
  'travel': ['shimmer', 'echo'],
  'business': ['echo', 'onyx'],
  'medical': ['nova', 'echo'],
  'emergency': ['echo', 'onyx'],
  'culture': ['fable', 'nova'],
  'news': ['echo', 'fable'],
  'opinion': ['fable', 'echo'],
  'advanced': ['echo', 'fable']
};

// Hash function for consistent voice selection
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

function getVoiceForPhrase(phrase) {
  const candidates = VOICE_MAPPING[phrase.category] || VOICE_MAPPING['general'];
  const seed = hashString(phrase.id);
  return candidates[seed % candidates.length];
}

// 365-day curriculum structure
const CURRICULUM_STRUCTURE = [
  // Month 1: Basics (Days 1-31)
  { days: [1, 31], theme: 'basics', categories: ['greeting', 'introduction', 'farewell', 'response'], difficulty: [1, 2] },
  
  // Month 2: Daily Life (Days 32-59)
  { days: [32, 59], theme: 'daily_life', categories: ['feeling', 'time', 'weather', 'food'], difficulty: [1, 3] },
  
  // Month 3: Social (Days 60-90)
  { days: [60, 90], theme: 'social', categories: ['family', 'social', 'hobby', 'entertainment'], difficulty: [2, 3] },
  
  // Month 4: Practical (Days 91-120)
  { days: [91, 120], theme: 'practical', categories: ['shopping', 'money', 'location', 'transportation'], difficulty: [2, 4] },
  
  // Month 5: Work (Days 121-151)
  { days: [121, 151], theme: 'work', categories: ['work', 'business', 'technology', 'request'], difficulty: [3, 4] },
  
  // Month 6: Travel (Days 152-181)
  { days: [152, 181], theme: 'travel', categories: ['travel', 'location', 'transportation', 'emergency'], difficulty: [3, 4] },
  
  // Month 7: Health (Days 182-212)
  { days: [182, 212], theme: 'health', categories: ['health', 'medical', 'feeling', 'emergency'], difficulty: [2, 4] },
  
  // Month 8: Entertainment (Days 213-243)
  { days: [213, 243], theme: 'entertainment', categories: ['entertainment', 'hobby', 'social', 'technology'], difficulty: [3, 4] },
  
  // Month 9: Modern Life (Days 244-273)
  { days: [244, 273], theme: 'modern', categories: ['technology', 'digital', 'environment', 'education'], difficulty: [3, 5] },
  
  // Month 10: Learning (Days 274-304)
  { days: [274, 304], theme: 'learning', categories: ['education', 'language', 'culture', 'opinion'], difficulty: [4, 5] },
  
  // Month 11: Society (Days 305-334)
  { days: [305, 334], theme: 'society', categories: ['news', 'opinion', 'culture', 'advanced'], difficulty: [4, 5] },
  
  // Month 12: Advanced (Days 335-365)
  { days: [335, 365], theme: 'advanced', categories: ['advanced', 'career', 'culture', 'opinion'], difficulty: [4, 5] }
];

// Phrase templates by category
const PHRASE_TEMPLATES = {
  greeting: [
    { text: "Hello! How are you today?", japanese: "こんにちは！今日はいかがですか？" },
    { text: "Good morning! Nice to see you.", japanese: "おはようございます！お会いできて嬉しいです。" },
    { text: "Hi there! What's up?", japanese: "こんにちは！元気ですか？" },
    { text: "Hey! Long time no see!", japanese: "やあ！久しぶりだね！" },
    { text: "Good afternoon! How's your day?", japanese: "こんにちは！今日はどうですか？" }
  ],
  introduction: [
    { text: "My name is Sarah.", japanese: "私の名前はサラです。" },
    { text: "I'm from Tokyo, Japan.", japanese: "私は日本の東京出身です。" },
    { text: "Nice to meet you!", japanese: "はじめまして！" },
    { text: "I'm a software engineer.", japanese: "私はソフトウェアエンジニアです。" },
    { text: "I'm twenty-five years old.", japanese: "私は25歳です。" }
  ],
  // ... (more templates will be added)
};

// Generate phrase data with progression
function generatePhrase(dayIndex, theme, categories, difficultyRange) {
  const category = categories[Math.floor(Math.random() * categories.length)];
  const difficulty = Math.floor(Math.random() * (difficultyRange[1] - difficultyRange[0] + 1)) + difficultyRange[0];
  
  // Determine level based on difficulty and day
  let level = 'beginner';
  if (dayIndex > 120 || difficulty >= 4) level = 'intermediate';
  if (dayIndex > 240 || difficulty >= 5) level = 'advanced';
  
  const id = `day${dayIndex.toString().padStart(3, '0')}`;
  
  // For now, create a basic structure (will be enhanced with actual content)
  const phrase = {
    id,
    dayIndex,
    text: `Learning phrase for day ${dayIndex}`, // Placeholder
    japanese: `第${dayIndex}日目の学習フレーズ`, // Placeholder
    pronunciation: `/ˈlɜrnɪŋ freɪz/`, // Placeholder
    tips: `Day ${dayIndex} focus: ${theme}`,
    category,
    difficulty,
    level,
    theme,
    voice: null // Will be assigned later
  };
  
  // Assign voice based on category
  phrase.voice = getVoiceForPhrase(phrase);
  
  return phrase;
}

function generate365Phrases() {
  console.log('📚 Generating 365-Day English Learning Curriculum');
  console.log('================================================\n');
  
  const allPhrases = [];
  
  CURRICULUM_STRUCTURE.forEach((period, periodIndex) => {
    const [startDay, endDay] = period.days;
    const daysInPeriod = endDay - startDay + 1;
    
    console.log(`📅 Period ${periodIndex + 1}: Days ${startDay}-${endDay} (${daysInPeriod} days)`);
    console.log(`   Theme: ${period.theme}`);
    console.log(`   Categories: ${period.categories.join(', ')}`);
    console.log(`   Difficulty: ${period.difficulty[0]}-${period.difficulty[1]}`);
    
    for (let day = startDay; day <= endDay; day++) {
      const phrase = generatePhrase(day, period.theme, period.categories, period.difficulty);
      allPhrases.push(phrase);
    }
    
    console.log(`   ✅ Generated ${daysInPeriod} phrases\n`);
  });
  
  // Statistics
  const stats = {
    total: allPhrases.length,
    byLevel: {
      beginner: allPhrases.filter(p => p.level === 'beginner').length,
      intermediate: allPhrases.filter(p => p.level === 'intermediate').length,
      advanced: allPhrases.filter(p => p.level === 'advanced').length
    },
    byVoice: {}
  };
  
  // Count voices
  allPhrases.forEach(phrase => {
    stats.byVoice[phrase.voice] = (stats.byVoice[phrase.voice] || 0) + 1;
  });
  
  console.log('📊 Generation Statistics');
  console.log('========================\n');
  console.log(`Total phrases: ${stats.total}`);
  console.log('\nBy Level:');
  Object.entries(stats.byLevel).forEach(([level, count]) => {
    console.log(`  ${level}: ${count} (${Math.round(count/stats.total*100)}%)`);
  });
  console.log('\nBy Voice:');
  Object.entries(stats.byVoice).forEach(([voice, count]) => {
    console.log(`  ${voice}: ${count} (${Math.round(count/stats.total*100)}%)`);
  });
  
  // Save to JSON
  const outputData = {
    metadata: {
      version: '365.0.0',
      generatedAt: new Date().toISOString(),
      totalPhrases: allPhrases.length,
      description: '365-Day English Learning Curriculum',
      curriculum: CURRICULUM_STRUCTURE,
      voiceMapping: VOICE_MAPPING
    },
    phrases: allPhrases
  };
  
  const outputPath = path.join(__dirname, '../phrases-365-skeleton.json');
  fs.writeFileSync(outputPath, JSON.stringify(outputData, null, 2));
  
  console.log(`\n💾 Saved skeleton to: phrases-365-skeleton.json`);
  console.log('📝 Next step: Populate with actual phrase content');
  
  return allPhrases;
}

// Export for use in other scripts
if (require.main === module) {
  generate365Phrases();
}

module.exports = { generate365Phrases, CURRICULUM_STRUCTURE, VOICE_MAPPING, getVoiceForPhrase };