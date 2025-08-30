# Issue #007: 学習コンテンツ拡張

**Priority**: 🟢 Low  
**Phase**: 3-4
**Estimated**: 2 weeks

## 概要
現在の1フレーズから、体系的な学習コンテンツライブラリに拡張する。

## 要件
- [ ] 30日分のフレーズコンテンツ作成
- [ ] 難易度別コンテンツ分類
- [ ] テーマ別学習コース
- [ ] 進捗追跡システム
- [ ] コンテンツ管理システム

## コンテンツ戦略

### 1. フレーズ設計方針
```typescript
interface ContentLevel {
  beginner: {
    wordCount: 3-5
    commonWords: true
    phonemesFocus: ['/th/', '/r/', '/l/']
    topics: ['挨拶', '自己紹介', '日常会話']
  }
  
  intermediate: {
    wordCount: 5-8
    idioms: true
    phonemesFocus: ['/v/', '/f/', 'linking']
    topics: ['ビジネス', '旅行', '趣味']
  }
  
  advanced: {
    wordCount: 8-12
    complexGrammar: true
    phonemesFocus: ['stress', 'intonation', 'rhythm']
    topics: ['議論', 'プレゼン', '感情表現']
  }
}
```

### 2. 30日コンテンツ設計
```
Week 1: 基本挨拶・自己紹介
- Day 1-3: 挨拶フレーズ
- Day 4-7: 自己紹介表現

Week 2: 日常会話
- Day 8-10: 時間・天気
- Day 11-14: 買い物・食事

Week 3: 感情・意見表現  
- Day 15-17: 感情表現
- Day 18-21: 意見・好み

Week 4: 実践的表現
- Day 22-24: 電話・メール
- Day 25-28: 旅行・道案内

Week 5+: 高度な表現
- ビジネス英語
- プレゼンテーション
- 議論・ディベート
```

### 3. 音声素材調達
- LJ Speech Dataset活用（Public Domain）
- 追加音声の収録・購入
- TTS（Text-to-Speech）の活用検討
- ライセンス管理システム

## データベース設計

### コンテンツ管理
```sql
-- フレーズマスター
CREATE TABLE phrase_master (
  id TEXT PRIMARY KEY,
  day_index INTEGER,
  level TEXT CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  category TEXT,
  text TEXT NOT NULL,
  text_jp TEXT NOT NULL,
  hint TEXT,
  audio_url TEXT,
  wpm_target INTEGER,
  target_phonemes TEXT[],
  pitch_pattern JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ユーザー進捗
CREATE TABLE user_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  phrase_id TEXT REFERENCES phrase_master(id),
  completed_at TIMESTAMP WITH TIME ZONE,
  best_score INTEGER,
  attempts_count INTEGER DEFAULT 0,
  mastery_level TEXT CHECK (mastery_level IN ('not_started', 'practicing', 'good', 'mastered'))
);
```

### 学習統計
```sql
-- 学習統計
CREATE TABLE learning_stats (
  user_id UUID REFERENCES users(id),
  total_phrases INTEGER DEFAULT 0,
  mastered_phrases INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  avg_daily_score DECIMAL(5,2),
  weak_phonemes TEXT[],
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## 学習システム機能

### 1. 適応的学習
```typescript
interface AdaptiveLearning {
  // ユーザーの弱点に基づいて次のフレーズを選択
  selectNextPhrase(userId: string): Promise<Phrase>
  
  // 過去の成績から推奨レベルを判定
  recommendLevel(userId: string): 'beginner' | 'intermediate' | 'advanced'
  
  // 復習が必要なフレーズを特定
  getReviewPhrases(userId: string): Promise<Phrase[]>
}
```

### 2. 進捗可視化
- 30日カレンダー表示
- 習得度ヒートマップ
- 音素別習得状況
- ストリーク・バッジシステム

### 3. 学習コース
```typescript
interface Course {
  id: string
  title: string
  description: string
  phrases: Phrase[]
  estimatedDays: number
  prerequisites?: string[]
}

// 例: ビジネス英語コース
const businessCourse: Course = {
  id: 'business-basics',
  title: 'ビジネス英語基礎',
  phrases: [/* 10-15 business phrases */],
  estimatedDays: 15,
  prerequisites: ['basic-conversation']
}
```

## コンテンツ作成ツール

### 1. 管理画面
```typescript
// 管理者用コンテンツエディタ
interface ContentEditor {
  createPhrase(data: PhraseData): Promise<void>
  uploadAudio(file: File, phraseId: string): Promise<void>
  generateHints(text: string): Promise<string>
  testPronunciation(phraseId: string): Promise<void>
}
```

### 2. 品質保証
- 音声品質チェック
- 難易度自動判定
- 音素分析の精度検証
- ユーザーテスト実施

### 3. A/Bテスト
- フレーズの効果測定
- ヒントの有効性評価
- 学習順序の最適化

## 成功基準
- [ ] 30日分の高品質フレーズを提供
- [ ] ユーザー継続率が60%以上（1ヶ月）
- [ ] 適応的学習により習得効率20%向上
- [ ] コンテンツ管理システムが効率運用可能

## 関連Issue
- #006 (高度な発音採点)
- #008 (プレミアムプラン)
- #011 (データ分析)