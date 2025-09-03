// Gemini用プロンプトテンプレート

export const VOCABULARY_PROMPTS = {
  // 基本情報生成プロンプト（Flash使用）
  vocabularyBase: (word: string) => `
You are a linguistic expert. Generate basic vocabulary information for the word "${word}".

Return ONLY valid JSON matching this exact structure:
{
  "word": "${word.toLowerCase()}",
  "word_japanese": "最も一般的な日本語訳（1つのみ）",
  "phonetic": "/発音記号/（IPA形式）",
  "cefr": "A1|A2|B1|B2|C1|C2",
  "primary_category": "actions|descriptions|things|people|time_space|emotions|nature|food|home|work|society|basic"
}

Requirements:
- word_japanese: Most common Japanese translation (single word/phrase)
- phonetic: IPA notation with slashes (e.g., /wɜːrd/)
- cefr: Based on word frequency and complexity
- primary_category: Choose the most appropriate category based on primary usage
- No additional text outside JSON
`,

  // 意味・品詞生成プロンプト（Pro使用）
  meanings: (word: string) => `
You are a linguistic expert. Generate meanings for the word "${word}" with different parts of speech.

Return ONLY valid JSON matching this exact structure:
[
  {
    "part_of_speech": "noun|verb|adjective|adverb|pronoun|preposition|conjunction|interjection|determiner|auxiliary_verb|modal_verb",
    "definition": "Clear English definition",
    "definition_japanese": "明確な日本語での定義",
    "order_index": 0
  }
]

Requirements:
- Maximum 5 meanings
- Most common meanings first
- Each part of speech should have its most representative definition
- order_index starts from 0 and increments by 1
- Definitions should be concise but clear
- Japanese definitions should be natural and accurate
- No additional text outside JSON array
`,

  // 例文生成プロンプト（Pro使用）
  examples: (word: string, meanings: any[]) => `
You are a linguistic expert. Generate example sentences for the word "${word}".

Here are the meanings to create examples for:
${meanings.map((m, i) => `${i}. [${m.part_of_speech}] ${m.definition}`).join('\n')}

Return ONLY valid JSON matching this exact structure:
[
  {
    "meaning_index": 0,
    "english": "Natural example sentence using the word",
    "japanese": "例文の自然な日本語訳"
  }
]

Requirements:
- One example per meaning
- meaning_index corresponds to the meaning position above (0-based)
- Examples should be practical and commonly used
- Sentences should be grammatically correct
- Japanese translations should be natural, not literal
- Length: 5-15 words per sentence
- No additional text outside JSON array
`,

  // 類義語・対義語生成プロンプト（Flash使用）
  synonymsAntonyms: (word: string) => `
You are a linguistic expert. Generate synonyms and antonyms for the word "${word}".

Return ONLY valid JSON matching this exact structure:
{
  "synonyms": ["synonym1", "synonym2", "synonym3"],
  "antonyms": ["antonym1", "antonym2"]
}

Requirements:
- synonyms: Maximum 5, most common first, lowercase
- antonyms: Maximum 3, only clear opposites, lowercase
- Empty array [] if none exist
- Single words preferred over phrases
- No additional text outside JSON
`,

  // コロケーション生成プロンプト（Pro使用）
  collocations: (word: string, partOfSpeech: string) => `
You are a linguistic expert. Generate collocations for the word "${word}" (${partOfSpeech}).

Return ONLY valid JSON matching this exact structure:
[
  {
    "type": "phrasal_verb|compound|pattern",
    "value": "collocation phrase"
  }
]

Requirements:
- Maximum 5 collocations
- Most common/useful first
- Types:
  - phrasal_verb: For verbs (e.g., "set up", "set off")
  - compound: Compound words (e.g., "sunset", "setup")
  - pattern: Common patterns (e.g., "set a goal", "set the table")
- value should be the complete phrase
- No additional text outside JSON array
`,

  // 学習ノート生成プロンプト（Flash使用）
  learningNotes: (word: string, meanings: any[]) => `
You are a language learning expert. Create a helpful learning note for the word "${word}".

Context: This word has ${meanings.length} different meanings as: ${meanings.map(m => m.part_of_speech).join(', ')}.

Return ONLY valid JSON matching this exact structure:
{
  "note": "簡潔で役立つ学習ヒント（日本語）"
}

Requirements:
- Note should be in Japanese
- Focus on memory tips, usage hints, or common mistakes
- Maximum 100 characters
- Should help Japanese learners remember or use the word correctly
- Can include etymology, mnemonics, or usage patterns
- No additional text outside JSON
`
}

// バリデーション用の期待される構造
export const EXPECTED_STRUCTURES = {
  vocabularyBase: {
    word: 'string',
    word_japanese: 'string',
    phonetic: 'string',
    cefr: 'string',
    primary_category: 'string'
  },
  meanings: 'array',
  examples: 'array',
  synonymsAntonyms: {
    synonyms: 'array',
    antonyms: 'array'
  },
  collocations: 'array',
  learningNotes: {
    note: 'string'
  }
}