# Issue #006: 高度な発音採点システム

**Priority**: 🟢 Low
**Phase**: 3-4
**Estimated**: 1 week

## 概要
現在の基本採点から、より高精度な発音分析・フィードバックシステムに拡張する。

## 要件
- [ ] 音素レベルの発音分析
- [ ] イントネーション（F0）分析
- [ ] 話速分析の高精度化
- [ ] 個別音素のフィードバック
- [ ] 音声波形の可視化

## 実装詳細

### 1. 音素分析システム
```typescript
interface PhonemeAnalysis {
  phoneme: string        // /ae/, /th/, etc.
  targetDuration: number // ms
  actualDuration: number // ms
  accuracy: number       // 0-1
  commonIssues: string[] // 母音の短縮化等
}

interface AdvancedScoringResult extends ScoringResult {
  phonemeAnalysis: PhonemeAnalysis[]
  intonationPattern: F0Point[]
  rhythmScore: RhythmAnalysis
  overallFluency: number
}
```

### 2. F0（基本周波数）分析
```typescript
interface F0Point {
  timeMs: number
  frequencyHz: number
}

interface IntonationAnalysis {
  targetPattern: F0Point[]
  actualPattern: F0Point[]
  similarity: number // 0-1
  issues: IntonationIssue[]
}
```

### 3. 話速・リズム分析
```typescript
interface RhythmAnalysis {
  wordsPerMinute: number
  targetWPM: number
  syllableStress: StressPattern[]
  pausePatterns: PauseAnalysis[]
  rhythmScore: number // 0-100
}
```

### 4. 音声可視化
- 波形表示コンポーネント
- F0パターンのグラフ
- 音素タイミングの可視化
- 改善点のハイライト表示

## 高度なフィードバック

### 個別音素指導
```typescript
const phonemeFeedback = {
  '/th/': {
    tips: ['舌を上下の歯で軽く挟む', '息を軽く出す'],
    commonMistakes: ['日本語の「サ」音になっている'],
    exercises: ['Think, Thank, Threeを繰り返す']
  }
  // 他の困難音素...
}
```

### イントネーション指導
- 文末上昇調・下降調の分析
- 強勢位置の正確性
- 自然な音調変化の評価

### 個人化学習
- ユーザー別の弱点音素追跡
- 過去の改善傾向分析
- カスタマイズされた練習提案

## 技術実装

### 音声分析ライブラリ
- Web Audio API活用
- FFT（高速フーリエ変換）による周波数解析
- 音素境界検出アルゴリズム

### データベース設計
```sql
-- 詳細分析結果保存
CREATE TABLE detailed_analysis (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id UUID REFERENCES attempts(id),
  phoneme_scores JSONB,
  f0_pattern JSONB,
  rhythm_analysis JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### パフォーマンス考慮
- WebWorkerで音声処理を分離
- 分析結果のキャッシュ
- 段階的分析（基本→詳細）

## UI/UX改善

### 結果表示の拡張
- タブ式表示（概要・詳細・可視化）
- インタラクティブな音声波形
- 改善提案の優先順位表示

### 学習進捗の可視化
- 音素別進捗レーダーチャート
- 週間・月間の改善傾向
- 達成バッジシステム

## 成功基準
- [ ] 音素レベルの精密な分析が可能
- [ ] F0分析により自然なイントネーション評価ができる
- [ ] ユーザーが具体的な改善点を理解できる
- [ ] 分析処理時間が5秒以内
- [ ] 分析精度が従来比30%向上

## 関連Issue
- #005 (実STT統合)
- #007 (学習コンテンツ拡張)
- #008 (プレミアムプラン)