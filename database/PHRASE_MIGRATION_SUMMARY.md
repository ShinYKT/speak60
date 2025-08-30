# Speak60 フレーズデータベース移行完了

## ✅ 移行準備完了

**日時**: 2025-08-28  
**ステータス**: 準備完了（手動実行待ち）  

## 🗄️ 実装内容

### 1. データベーススキーマ
**ファイル**: `database/02_phrases_schema.sql`

```sql
-- 3つのテーブル
CREATE TABLE phrases (...)           -- 365日分のフレーズ
CREATE TABLE phrase_statistics (...) -- 学習効果統計
CREATE TABLE phrase_categories (...) -- 38カテゴリ管理

-- 4つの主要関数
get_phrase_by_day()           -- 日付指定取得
update_phrase_statistics()    -- 学習統計更新
get_phrases_by_category()     -- カテゴリ別取得
search_phrases()              -- 全文検索
```

### 2. 移行スクリプト
**ファイル**: `scripts/migrate-phrases.js`
- 365フレーズの一括移行
- バッチ処理（50件ずつ）
- エラーハンドリング完備
- 移行後統計表示

### 3. データベースサービス拡張
**ファイル**: `src/lib/database.ts`
```typescript
// 新機能追加
async getPhraseByDay(dayIndex: number)
async getPhrasesByCategory(category: string) 
async searchPhrases(query: string)
async updatePhraseStatistics(...)
async getAllPhrases(limit?, offset?)
async getPhraseCategories()
```

### 4. フレーズライブラリ更新
**ファイル**: `src/lib/phrases.ts`
- ✅ 全関数をasync/await対応
- ✅ JSONファイル → データベース呼び出し
- ✅ 後方互換性維持
- ✅ エラーハンドリング追加

## 🚀 実行手順

### Step 1: Supabaseでスキーマ実行
```
1. https://supabase.com/dashboard/project/jkowcllbtapjebnimhyy/sql にアクセス
2. database/02_phrases_schema.sql の内容をコピー&ペースト
3. 「RUN」ボタンをクリック
```

### Step 2: 環境変数設定
`.env.local`で`SUPABASE_SERVICE_ROLE_KEY`を設定

### Step 3: データ移行実行
```bash
npm run migrate-phrases
```

## 📊 移行後の利点

### ✅ メンテナンス性向上
- **管理画面対応**: フレーズ編集UI作成可能
- **検索機能**: 全文検索・カテゴリ検索
- **統計分析**: 学習効果の数値化

### ✅ パフォーマンス向上
- **インデックス**: day_index, category, level等
- **RLS**: セキュリティ確保
- **関数**: 複雑なクエリを最適化

### ✅ スケーラビリティ
- **無制限フレーズ**: 365日以上対応可能
- **多言語対応**: 将来的な拡張
- **A/Bテスト**: フレーズ効果測定

## 🎯 データ構造

### 元データ（phrases-365-complete.json）
```json
{
  "metadata": {
    "totalPhrases": 365,
    "byLevel": {"beginner": 120, "intermediate": 233, "advanced": 12},
    "byVoice": {"nova": 77, "echo": 136, "shimmer": 71, "fable": 52, "onyx": 29}
  },
  "phrases": [
    {
      "id": "day001",
      "dayIndex": 1,
      "text": "Good morning!",
      "japanese": "おはようございます！",
      "category": "greeting",
      "difficulty": 1,
      "level": "beginner",
      "voice": "nova"
    }
  ]
}
```

### データベース構造
```sql
phrases (
  id VARCHAR(20),           -- "day001"
  day_index INTEGER,        -- 1
  text TEXT,               -- "Good morning!"
  japanese TEXT,           -- "おはようございます！"
  category VARCHAR(50),    -- "greeting"
  difficulty INTEGER,      -- 1
  level VARCHAR(20),       -- "beginner"
  voice VARCHAR(20),       -- "nova"
  word_count INTEGER,      -- 2
  estimated_duration DECIMAL(3,1) -- 3.2秒
)
```

## 📋 移行チェックリスト

- [x] **データベーススキーマ作成** - `02_phrases_schema.sql`
- [x] **移行スクリプト作成** - `migrate-phrases.js`
- [x] **データベースサービス拡張** - `database.ts`
- [x] **フレーズライブラリ更新** - `phrases.ts`
- [x] **package.jsonスクリプト追加** - `npm run migrate-phrases`
- [ ] **Supabaseでスキーマ実行** - 手動作業待ち
- [ ] **環境変数設定** - `SUPABASE_SERVICE_ROLE_KEY`
- [ ] **データ移行実行** - `npm run migrate-phrases`
- [ ] **動作確認** - フレーズ取得テスト

## 🎉 移行完了後の確認方法

```javascript
// 1. 日付指定取得テスト
const phrase1 = await getPhraseByDay(1)
console.log(phrase1.text) // "Good morning!"

// 2. カテゴリ検索テスト  
const greetings = await getPhrasesByCategory('greeting')
console.log(greetings.length) // 2件

// 3. 全文検索テスト
const results = await searchPhrases('morning')
console.log(results[0].text) // "Good morning!"
```

---

**次のステップ**: Supabaseでスキーマを実行し、データ移行を完了してください。

**🎯 移行理由**: 将来のメンテナンス性・拡張性・学習分析機能のため、JSONからデータベースへの移行を実施しました。