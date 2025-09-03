// 品詞の日本語マッピング
export const partOfSpeechMapping: Record<string, string> = {
  'noun': '名詞',
  'verb': '動詞',
  'adjective': '形容詞',
  'adverb': '副詞',
  'pronoun': '代名詞',
  'preposition': '前置詞',
  'conjunction': '接続詞',
  'interjection': '間投詞',
  'determiner': '限定詞',
  'article': '冠詞',
  'exclamation': '感嘆詞'
};

// カテゴリの日本語マッピング
export const categoryMapping: Record<string, string> = {
  'emotions': '感情',
  'descriptions': '形容・状態',
  'actions': '動作',
  'people': '人',
  'things': '物',
  'time': '時間',
  'basic': '基本'
};

// 難易度の日本語マッピング
export const difficultyMapping: Record<string, string> = {
  'easy': 'かんたん',
  'medium': 'ふつう',
  'basic': 'きほん'
};

// 品詞を日本語に変換
export function translatePartOfSpeech(partOfSpeech: string): string {
  return partOfSpeechMapping[partOfSpeech.toLowerCase()] || partOfSpeech;
}

// カテゴリを日本語に変換
export function translateCategory(category: string): string {
  return categoryMapping[category.toLowerCase()] || category;
}

// 難易度を日本語に変換
export function translateDifficulty(difficulty: string): string {
  return difficultyMapping[difficulty.toLowerCase()] || difficulty;
}

// カテゴリのオプション一覧を日本語で取得
export function getCategoryOptions(categories: string[]): Array<{ value: string; label: string }> {
  return categories.map(category => ({
    value: category,
    label: category === 'all' ? 'すべて' : translateCategory(category)
  }));
}

// 難易度のオプション一覧を日本語で取得
export function getDifficultyOptions(difficulties: string[]): Array<{ value: string; label: string }> {
  return difficulties.map(difficulty => ({
    value: difficulty,
    label: difficulty === 'all' ? 'すべて' : translateDifficulty(difficulty)
  }));
}