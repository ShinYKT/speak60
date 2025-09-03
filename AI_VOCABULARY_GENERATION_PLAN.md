# AI駆動型単語生成システム実装計画

## 概要
Gemini 2.5 Pro/Flash を使用して、単語データを段階的に生成し、DB構造に合わせて保存するシステムの実装

## 実装日時
2025-01-02

## 技術スタック
- **AIモデル**: Google Gemini 2.5 Pro / 2.5 Flash
- **バックエンド**: Next.js 14 API Routes
- **データベース**: Supabase (PostgreSQL)
- **検証**: Zod
- **テスト**: Playwright

## 作業タスク一覧

### Phase 1: 基盤実装（優先度: 高）

#### 1.1 Gemini API統合
- [ ] Gemini SDK インストール (`@google/generative-ai`)
- [ ] API キー環境変数設定 (`GEMINI_API_KEY`)
- [ ] Gemini クライアント初期化モジュール作成
- [ ] モデル切り替えロジック実装（2.5 Pro / 2.5 Flash）

#### 1.2 APIエンドポイント作成
- [ ] `/api/admin/vocabulary/ai-generate` エンドポイント作成
- [ ] リクエスト/レスポンス型定義
- [ ] エラーハンドリング実装
- [ ] レート制限実装

#### 1.3 データ検証層
- [ ] Zod スキーマ定義（全テーブル分）
- [ ] 検証ミドルウェア実装
- [ ] エラーメッセージ日本語化

### Phase 2: AI生成ロジック実装（優先度: 高）

#### 2.1 段階的生成関数
- [ ] `generateVocabularyBase()` - 基本情報生成（Flash）
- [ ] `generateMeanings()` - 意味・品詞生成（Pro）
- [ ] `generateExamples()` - 例文生成（Pro）
- [ ] `generateSynonymsAntonyms()` - 類義語・対義語（Flash）
- [ ] `generateCollocations()` - コロケーション（Pro）
- [ ] `generateLearningNotes()` - 学習ノート（Flash）

#### 2.2 プロンプトテンプレート
- [ ] 各生成関数用プロンプト作成
- [ ] JSON構造指定の明確化
- [ ] 制約条件の記述

#### 2.3 生成結果の統合
- [ ] 各段階の結果を統合する関数
- [ ] データ整合性チェック
- [ ] 欠損データ補完ロジック

### Phase 3: DB保存処理（優先度: 高）

#### 3.1 NGSL確認
- [ ] NGSL_1.2_stats.csv 読み込み処理
- [ ] 単語マッチング関数
- [ ] タグ付与ロジック

#### 3.2 トランザクション処理
- [ ] vocabulary テーブル挿入
- [ ] vocabulary_meanings 挿入
- [ ] vocabulary_examples 挿入
- [ ] vocabulary_synonyms 挿入
- [ ] vocabulary_antonyms 挿入
- [ ] vocabulary_collocations 挿入
- [ ] vocabulary_learning_notes 挿入
- [ ] vocabulary_tag_relations 挿入（NGSL該当時）

#### 3.3 ロールバック処理
- [ ] エラー時の部分的データ削除
- [ ] トランザクション管理

### Phase 4: 管理画面UI更新（優先度: 中）

#### 4.1 生成ボタン改修
- [ ] 「AI生成」ボタンに変更
- [ ] 生成中の進捗表示（段階表示）
- [ ] 各段階の完了状態表示

#### 4.2 生成結果プレビュー
- [ ] 全データの構造化表示
- [ ] 編集可能フィールドの実装
- [ ] 保存前の最終確認画面

#### 4.3 エラー表示
- [ ] 段階別エラー表示
- [ ] リトライボタン実装
- [ ] 部分的成功の表示

### Phase 5: テスト実装（優先度: 高）

#### 5.1 単体テスト
- [ ] プロンプト生成テスト
- [ ] データ検証テスト
- [ ] NGSL判定テスト

#### 5.2 E2Eテスト（Playwright）
- [ ] 単語生成フロー全体
- [ ] エラーケース
- [ ] DB保存確認

### Phase 6: 最適化（優先度: 低）

#### 6.1 パフォーマンス
- [ ] 並列処理の実装（可能な部分）
- [ ] キャッシュ戦略
- [ ] レスポンス時間計測

#### 6.2 コスト最適化
- [ ] 使用トークン数追跡
- [ ] モデル自動選択ロジック
- [ ] 月次コスト集計

## ファイル構成

```
src/
├── lib/
│   ├── gemini/
│   │   ├── client.ts          # Geminiクライアント
│   │   ├── prompts.ts         # プロンプトテンプレート
│   │   └── models.ts          # モデル設定
│   ├── vocabulary-generation/
│   │   ├── generator.ts       # 生成メインロジック
│   │   ├── validator.ts       # データ検証
│   │   ├── ngsl-checker.ts    # NGSL確認
│   │   └── db-saver.ts        # DB保存処理
│   └── types/
│       └── ai-generation.ts   # 型定義
├── app/
│   └── api/
│       └── admin/
│           └── vocabulary/
│               └── ai-generate/
│                   └── route.ts  # APIエンドポイント
└── tests/
    └── ai-vocabulary-generation.spec.ts  # E2Eテスト
```

## 環境変数追加

```env
# .env.local に追加
GEMINI_API_KEY=your-api-key-here
```

## 推定作業時間

- Phase 1: 2時間
- Phase 2: 3時間
- Phase 3: 2時間
- Phase 4: 2時間
- Phase 5: 2時間
- Phase 6: 1時間

**合計: 約12時間**

## リスクと対策

| リスク | 対策 |
|-------|------|
| Gemini APIレート制限 | バックオフ戦略、キューイング |
| 生成品質のばらつき | Temperature調整、プロンプト改善 |
| コスト超過 | 月次上限設定、アラート |
| DB不整合 | トランザクション、検証強化 |

## 成功基準

1. 単語入力から30秒以内に全データ生成完了
2. 生成精度90%以上（手動修正不要率）
3. NGSLタグ付与100%正確
4. エラー率5%未満

## 次のステップ

1. このプランの承認
2. Phase 1から順次実装開始
3. 各Phaseごとにテストと確認

---

**このプランで実装を開始してよろしいでしょうか？**