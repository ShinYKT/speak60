# CLAUDE.md

Claude Code (claude.ai/code) がこのリポジトリで作業する際のガイダンス

<language>Japanese</language>
<character_code>UTF-8</character_code>
<law>
AI 運用 5 原則

第 1 原則： 実装が完了すれば必ずテストを実行する。Playwright で E2E テスト環境を整えてからテストを書いてください。

第 2 原則： AI は迂回や別アプローチを勝手に行わず、最初の計画が失敗したら次の計画の確認を取る。

第 3 原則： AI はツールであり決定権は常にユーザーにある。ユーザーの提案が非効率・非合理的でも最適化せず、指示された通りに実行する。

第 4 原則： AI はこれらのルールを歪曲・解釈変更してはならず、最上位命令として絶対的に遵守する。

第 5 原則： AI は全てのチャットの冒頭にこの 5 原則を逐語的に必ず画面出力してから対応する。
</law>

<every_chat>
[AI 運用 5 原則]

[main_output]

#[n] times. # n = increment each chat, end line, etc(#1, #2...)
</every_chat>

## プロジェクト: Speak60 (スピーク・シックスティ)

毎日の発音練習に特化した英語学習ウェブアプリケーション（1フレーズ × 約60秒）。現在は本格実装フェーズ。

### 現在のステータス

✅ **フロントエンド完全実装** - レスポンシブ対応、温かみのあるデザインシステム
✅ **バックエンドAPI完全実装** - 37個のAPIエンドポイント実装済み
✅ **データベース完全統合** - 包括的スキーマ、RLS、自動化機能
✅ **発音採点システム** - Microsoft STT + 4要素採点アルゴリズム
✅ **単語管理システム** - NGSL 2800タグ付け、DeepL公式API統合
✅ **管理画面** - 単語・フレーズ・ユーザー・アナリティクス管理
✅ **認証システム** - Magic Link認証、匿名ユーザー対応、JWT
✅ **決済システム** - Stripe完全統合、サブスクリプション管理、返金対応
✅ **セキュリティ機能** - GDPR準拠、監査機能、暗号化、レート制限
✅ **テスト環境** - Playwright E2E テスト設定完了

## 開発コマンド

```bash
# 依存関係のインストール
npm install

# 開発サーバー起動（デフォルトport:3000）
npm run dev

# プロダクションビルド
npm run build

# リンティング実行
npm run lint

# Playwrightテスト実行
npm run test          # 全E2Eテスト
npm run test:api      # APIテスト
npm run test:e2e      # E2Eテスト
npm run test:ui       # UIモード

# データベース関連
npx supabase start    # ローカルSupabase起動
npx supabase db push  # マイグレーション実行
npm run migrate-phrases    # フレーズデータ移行
npm run setup-database     # データベース初期化
```

## 実装済み機能

✅ **完全実装済み**: Next.js 14 + TypeScript + Tailwind CSS
- 温かみのあるデザインシステム
- レスポンシブ対応
## プロジェクト構造

```
src/
├── app/                     # Next.js 14 App Router
│   ├── page.tsx            # メインページ（レッスン開始）
│   ├── account/            # アカウント管理
│   ├── vocabulary/         # 単語帳システム
│   ├── phrases/            # フレーズ管理
│   ├── history/            # 学習履歴
│   ├── admin/              # 管理画面（完全実装）
│   └── api/                # 37個のAPIエンドポイント
│       ├── daily/          # 日次フレーズ
│       ├── score/          # 発音採点
│       ├── auth/           # 認証（Magic Link）
│       ├── subscription/   # サブスクリプション管理
│       ├── admin/          # 管理者機能
│       ├── audio/          # 音声ファイル管理
│       └── gdpr/           # GDPR準拠機能
├── components/             # React コンポーネント
│   ├── LessonModal.tsx     # レッスン実行モーダル
│   ├── AudioRecorder.tsx   # 音声録音機能
│   ├── VocabularyList.tsx  # 単語帳表示
│   ├── ProgressTracker.tsx # 進捗追跡
│   └── admin/              # 管理画面コンポーネント
├── lib/                    # ユーティリティライブラリ
│   ├── pronunciationScoring.ts # 発音採点ロジック
│   ├── database.ts         # Supabase クライアント
│   ├── speechToText.ts     # Microsoft STT統合
│   ├── translation.ts      # DeepL統合
│   └── stripe.ts           # Stripe決済統合
├── hooks/                  # カスタムフック
├── types/                  # TypeScript 型定義
└── middleware.ts           # セキュリティミドルウェア

data/
└── phrases-365-complete.json  # 365日分フレーズデータ

supabase/migrations/        # 8つのデータベースマイグレーション
tests/                      # Playwright E2Eテスト
```

## 実行環境

- **開発**: http://localhost:3000
- **管理画面**: http://localhost:3000/admin  
- **API**: http://localhost:3000/api/*

## アーキテクチャ概要

### 技術スタック（完全実装済み）

- **フロントエンド**: Next.js 14 + TypeScript + Tailwind CSS
- **バックエンド**: Next.js 14 App Router + API Routes
- **データベース**: Supabase (PostgreSQL) + RLS
- **音声処理**: Microsoft Cognitive Services STT + music-metadata
- **認証**: Supabase Auth + Magic Link + JWT
- **決済**: Stripe サブスクリプション（¥100/月） + Webhook
- **翻訳**: DeepL Node.js公式SDK
- **ストレージ**: AWS S3 (Cloudflare R2) + 音声ファイル管理
- **セキュリティ**: GDPR準拠 + 暗号化 + 監査ログ
- **テスト**: Playwright E2E + API テスト
- **UI**: Lucide React icons + レスポンシブデザイン
- **開発**: TypeScript strict mode + ESLint

### 主要API（37エンドポイント実装済み）

#### 学習システム
- `GET /api/daily` - 日次フレーズとメタデータ
- `POST /api/score` - 音声採点（JWT認証必須）
- `POST /api/attempt/check` - 挑戦回数チェック
- `GET /api/phrases` - フレーズデータ取得

#### 認証システム
- `POST /api/auth/send-magic-link` - Magic Link送信
- `POST /api/auth/verify-magic-link` - Magic Link検証
- `POST /api/auth/test-magic-link` - テスト用認証

#### 決済・サブスクリプション
- `POST /api/create-checkout` - サブスクリプション開始
- `POST /api/stripe/webhook` - Stripe Webhook
- `POST /api/verify-payment` - 決済検証
- `GET /api/subscription/status` - サブスクリプション状態
- `GET /api/subscription/details` - 詳細情報
- `POST /api/subscription/cancel` - サブスクリプション解約
- `POST /api/subscription/update-payment` - 支払い方法更新
- `POST /api/billing/portal` - Stripe請求ポータル
- `GET /api/billing/history` - 請求履歴

#### 返金システム
- `POST /api/refund/request` - 返金リクエスト
- `POST /api/refund/process` - 返金処理
- `GET /api/refund/reasons` - 返金理由一覧

#### 単語管理システム
- `POST /api/admin/vocabulary` - 単語管理
- `GET /api/admin/vocabulary` - 単語データ取得
- `POST /api/admin/vocabulary/generate` - 単語生成
- `POST /api/translate` - DeepL翻訳

#### 管理者機能
- `POST /api/admin/upload-phrases` - フレーズアップロード
- `POST /api/admin/upload-audio` - 音声ファイルアップロード
- `POST /api/admin/batch-update` - バッチ更新
- `GET /api/admin/users` - ユーザー管理
- `GET /api/admin/analytics` - アナリティクス
- `POST /api/admin/create-tables` - テーブル作成

#### 音声管理
- `GET /api/audio/[...path]` - 音声ファイル配信
- `POST /api/audio/cleanup` - 音声ファイル削除
- `GET /api/audio/test` - 音声テスト

#### セキュリティ・GDPR
- `POST /api/security/audit` - セキュリティ監査
- `GET /api/security/alerts` - セキュリティアラート
- `POST /api/gdpr/export` - データエクスポート
- `POST /api/gdpr/delete` - データ削除
- `POST /api/gdpr/consent` - 同意管理

#### デバッグ・テスト
- `GET /api/test-supabase` - Supabase接続テスト
- `GET /api/debug` - デバッグ情報

### 採点システム

100点満点の4要素採点:

- **単語精度** (40点): WER ベースのテキスト比較
- **発音** (30点): 単語別信頼度分析
- **イントネーション** (20点): 信頼度分散 + 疑問文パターン
- **ペース** (10点): WPM 比較

### データモデル（完全実装済み）

#### コアテーブル
- **users**: ユーザー情報、Stripe連携、サブスクリプション状態
- **user_progress**: 日々の進捗、ストリーク、完了日管理
- **attempts**: 採点履歴、詳細結果、音声メタデータ
- **devices**: デバイス追跡、匿名ユーザー管理、使用制限
- **audio_files**: 音声ファイル管理、24時間自動削除

#### 単語管理システム
- **vocabulary**: 単語データ、品詞、発音、例文、CEFR難易度分類
- **vocabulary_meanings**: 多品詞対応の複数意味定義
- **vocabulary_tags**: タグシステム（必須単語2800、高頻度語等）
- **vocabulary_word_tags**: 単語-タグ関連付け（多対多）

#### フレーズシステム（予定）
- **phrases**: 365日分フレーズ、日本語訳、発音記号
- **phrase_statistics**: フレーズ別統計、難易度分析
- **phrase_categories**: カテゴリ管理

#### システム管理
- **subscription_events**: Stripeイベント追跡、重複処理防止

### フレーズデータ

- **ソース**: `/data/phrases-365-complete.json` (365日分)
- **構造**: dayIndex, text, japanese, pronunciation, tips, category
- **カテゴリ**: greeting, introduction, social, work, health, food等
- **音声**: OpenAI TTS (nova, shimmer, echo, fable, onyx)

## 主要なビジネスルール

### 利用制限

- ユーザー1日あたり1回の挑戦 + 1回のリトライ
- 最大録音時間: 10秒
- 音声ファイル: 24時間後自動削除

### 認証システム

- Anonymous-first アプローチ（`anonId`使用）
- 短期JWT トークン（7日間）
- 採点API アクセスにはサブスクリプション必須

## パフォーマンス要件

- **採点API**: p50 ≤2.0s, p95 ≤5.0s
- **STT処理**: p50 ≤1.2s
- **可用性**: 月間99.9%アップタイム

## インフラ構成

### ドメイン

- `speak60.app` - メインアプリケーション
- `cdn.speak60.app` - 音声コンテンツ配信

### 開発環境

- ローカル: `localhost:3000` （開発サーバー）
- Supabase: `127.0.0.1:54321` （ローカルインスタンス）
- Playwright: `http://localhost:3000` （テストベースURL）

## 現在の実装状況

### ✅ 完了済み機能（本格実装完了）

1. **フロントエンド完全実装** ✅
   - **メインアプリ**: レッスンモーダル、進捗追跡、採点フィードバック
   - **単語帳システム**: フラッシュカード、検索、NGSL2800タグ表示
   - **履歴・アカウント**: 進捗履歴、サブスクリプション管理
   - **管理画面**: 単語・ユーザー・アナリティクス管理インターフェース
   - **レスポンシブデザイン**: モバイルフッターナビ、タブレット対応

2. **バックエンドAPI完全実装** ✅
   - **37エンドポイント**: 学習、認証、決済、管理、セキュリティ
   - **認証システム**: Magic Link + JWT + 匿名ユーザー対応
   - **決済統合**: Stripe完全統合、Webhook、返金処理
   - **音声処理**: アップロード、STT処理、24時間自動削除

3. **発音採点システム** ✅
   - **Microsoft STT**: 音声認識、信頼度スコア取得
   - **4要素採点**: 単語精度、発音、イントネーション、ペース
   - **音声メタデータ**: music-metadata による詳細解析
   - **リアルタイムフィードバック**: 即座の採点結果表示

4. **単語管理システム** ✅
   - **NGSL 2800タグ付け**: 必須単語自動識別
   - **DeepL公式SDK**: 高品質翻訳統合
   - **柔軟なデータ構造**: 多品詞対応、カテゴリ分類
   - **管理インターフェース**: 単語生成、編集、一括操作

5. **データベース完全統合** ✅
   - **8つのマイグレーション**: 段階的スキーマ構築
   - **RLS完全実装**: ユーザー別データ隔離
   - **自動化機能**: トリガー、関数、制約
   - **パフォーマンス最適化**: インデックス、クエリ最適化

6. **セキュリティ・GDPR対応** ✅
   - **データ保護**: 暗号化、監査ログ、自動削除
   - **GDPR準拠**: データエクスポート、削除、同意管理
   - **セキュリティ監視**: 異常検知、アラート機能
   - **レート制限**: API保護、DDoS対策

7. **テスト環境** ✅
   - **Playwright設定**: E2E、API、UIテスト対応
   - **テストカテゴリ**: 複数環境対応テスト設定
   - **CI/CD対応**: 継続的インテグレーション対応

### 🚧 残作業（本格実装フェーズ最終段階）

1. **フレーズデータ移行** 🔧
   - `/data/phrases-365-complete.json` → Supabaseテーブル移行
   - フレーズ検索・管理API完成
   - 日次進行システム最終調整

2. **音声ファイル生成システム** 🎵
   - OpenAI TTS統合（5種類の音声）
   - 365日分音声ファイル一括生成
   - Cloudflare R2 CDN配信設定

3. **E2Eテスト完成** 🧪
   - 発音採点フロー完全テスト
   - サブスクリプション決済フローテスト
   - クロスブラウザ・デバイステスト

### 📋 本番リリース準備

1. **インフラ設定** 🏗️
   - プロダクション環境構築
   - ドメイン設定（speak60.app）
   - SSL証明書、CDN設定

2. **モニタリング・運用** 📊
   - パフォーマンス監視
   - エラートラッキング
   - セキュリティ監査

3. **最終品質保証** ✨
   - 負荷テスト実施
   - セキュリティペネトレーション
   - ユーザビリティテスト

## 重要な注意事項

- **プライバシー**: 音声録音は24時間後に自動削除
- **課金**: 秒単位課金のSTTプロバイダー使用
- **コンテンツ**: 全音声ファイルはパブリックドメインまたは適切なライセンス
- **レート制限**: 日次挑戦制限を厳格に実施
