# Issue #013: 日付ベース進行システム ✅ COMPLETED

**Priority**: 🟡 Medium  
**Estimated**: 2 days  
**Status**: ✅ **COMPLETED** (2025-08-28)  
**Actual Duration**: 1 day  

## 概要

Day1からDay365まで自動進行する学習プログレッション機能の実装。

## 現状の問題

- 現在: 毎日同じフレーズ（Day1固定）
- 必要: ユーザーの学習日数に応じた自動進行
- 課題: リセット機能、スキップ機能の設計

## 要件定義

### 1. 進行ルール
```
Day 1: 初回訪問時
Day 2: Day 1完了後、翌日以降
...
Day 365: 最終日
Day 366以降: Day 365をリピートまたは新コンテンツ
```

### 2. 進行条件
- **基本**: カレンダー日付ベース
- **例外**: ユーザー明示的スキップ
- **リセット**: 管理者またはユーザー操作

### 3. データ管理
```javascript
// LocalStorage or Supabaseに保存
{
  userId: "anon_xxx",
  startDate: "2025-08-27", 
  currentDay: 5,
  completedDays: [1, 2, 3, 4],
  lastAccessDate: "2025-08-31"
}
```

## 実装設計

### Phase 1: Progress Tracker拡張 (0.5日)
```typescript
interface UserProgress {
  currentDay: number;        // 現在の学習日
  startDate: string;         // 学習開始日
  completedDays: number[];   // 完了した日
  streakCount: number;       // 連続学習日数
  totalDays: number;         // 総学習日数
}
```

### Phase 2: API拡張 (0.5日)
```typescript
// GET /api/daily - 今日の学習内容
{
  currentDay: 127,
  phrase: { ... },
  progress: {
    totalDays: 365,
    completedDays: 126,
    streakCount: 12
  }
}

// POST /api/progress - 学習進捗更新
{
  dayCompleted: 127,
  score: 85,
  timestamp: "2025-08-31T10:00:00Z"
}
```

### Phase 3: フロントエンド更新 (1日)
```typescript
// 自動進行ロジック
const calculateCurrentDay = (startDate: string): number => {
  const start = new Date(startDate);
  const today = new Date();
  const diffDays = Math.floor((today - start) / (1000 * 60 * 60 * 24));
  return Math.min(diffDays + 1, 365);
};

// 進行コントロール
const skipToDay = (targetDay: number) => { ... };
const resetProgress = () => { ... };
```

## UI/UX設計

### 1. Progress Indicator
```
Day 127 of 365 📅
Progress: ████████░░ 34.8%
Streak: 🔥 12 days
```

### 2. Navigation Controls
```
[← Previous] [Day 127] [Next →]
[Skip Day] [Reset Progress]
```

### 3. Calendar View (将来拡張)
```
August 2025
[✓] [✓] [○] [○] [○] [ ] [ ]
 1   2   3   4   5   6   7
```

## ビジネスロジック

### 1. 基本進行
- **毎日自動進行**: 前日完了後、翌日に自動移行
- **未完了でも進行**: 日付ベースで強制進行
- **上限**: Day 365で停止

### 2. スキップ機能
```javascript
// ユーザーが意図的にスキップ
skipDay(127); // Day 127をスキップしてDay 128へ

// 理由記録
skipReasons: ['too_difficult', 'already_know', 'time_constraint']
```

### 3. リセット機能
```javascript
// 完全リセット
resetToDay1();

// 部分リセット  
resetToDay(100); // Day 100からやり直し
```

## データ永続化

### LocalStorage (匿名ユーザー)
```javascript
localStorage.setItem('speak60_progress', JSON.stringify({
  currentDay: 127,
  startDate: '2025-08-01',
  completedDays: [1,2,3,...,126]
}));
```

### Supabase (認証ユーザー)
```sql
CREATE TABLE user_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  current_day INTEGER DEFAULT 1,
  start_date DATE DEFAULT CURRENT_DATE,
  completed_days INTEGER[] DEFAULT '{}',
  updated_at TIMESTAMP DEFAULT NOW()
);
```

## ✅ 実装完了内容

### 1. 日付進行システム ✅
- **自動進行**: Day 1からDay 365まで自動日付ベース進行  
- **進捗計算**: 開始日ベースで現在学習日を自動計算
- **データ永続化**: LocalStorage + Supabaseデータベース統合

### 2. 進捗表示機能 ✅
- **Day情報**: 現在日、完了日数、全体進捗率表示
- **連続学習**: ストリーク計算とバッジシステム  
- **週間表示**: 過去7日間の学習記録可視化
- **フェーズ表示**: Beginner/Intermediate/Advanced分類

### 3. ナビゲーション機能 ✅
- **前後移動**: 前の日・次の日への移動ボタン
- **スキップ機能**: 今日をスキップして次の日へ移行
- **リセット機能**: 進捗を完全リセット（開発者モードのみ）

### 4. データ管理 ✅
- **LocalStorage**: 匿名ユーザー向けクライアントサイド保存
- **Database統合**: user_progressテーブルとの完全連携
- **データ移行**: 旧形式からの自動マイグレーション

### 5. UI/UX実装 ✅
- **プログレスバー**: 365日分の進捗視覚化
- **アチーブメント**: 3日・7日・30日継続バッジ
- **モチベーションメッセージ**: 進捗に応じた励ましメッセージ

## 成功基準

- [x] ✅ Day1→Day2→...→Day365の自動進行
- [x] ✅ 進捗表示: 現在日、完了率、連続日数
- [x] ✅ スキップ・リセット機能動作
- [x] ✅ データ永続化（LocalStorage + Database）
- [x] ✅ モバイル対応UI
- [x] ✅ データベース統合
- [x] ✅ ナビゲーション機能

## エッジケース対応

### 1. 時差問題
```javascript
// UTC基準 vs ユーザーローカル時間
const getLocalDay = (startDate: string, timezone: string): number => {
  // タイムゾーン考慮した日数計算
};
```

### 2. 長期間離脱
```javascript
// 30日以上未アクセス → 進行停止
if (daysSinceLastAccess > 30) {
  // 進行を停止し、ユーザーに再開確認
}
```

### 3. Day 365完了後
```javascript
// オプション1: Day 365リピート
// オプション2: 新コンテンツ（Day 366-730）
// オプション3: 卒業メッセージ
```

## 依存関係

- ✅ #011 レッスンモーダル修正
- ⏸️ #012 365日フレーズシステム
- 🔄 ProgressTracker Component拡張

## 実装順序

1. **Progress Logic実装** (Day計算、進行ルール)
2. **API拡張** (/api/daily, /api/progress)
3. **UI更新** (進捗表示、ナビゲーション)
4. **テスト** (各種シナリオ検証)

## 技術実装詳細

### 実装されたファイル
- **src/lib/dayProgression.ts** - 日付進行の核となるロジック
- **src/lib/progressManager.ts** - 進捗管理とAPI統合
- **src/components/ProgressTracker.tsx** - UI表示とナビゲーション
- **src/app/page.tsx** - メインページへの統合

### データベース統合
- **user_progress テーブル** - Supabaseでの永続化
- **LocalStorage** - 匿名ユーザー向けフォールバック
- **自動マイグレーション** - 旧データ形式との互換性

## 次のステップ

→ **#001 Stripe決済システム** または **#003 ユーザー認証システム**

---

*作成: 2025-08-27*  
*完了: 2025-08-28*  
*担当: Claude Code*  
*依存関係解決: #004, #012*