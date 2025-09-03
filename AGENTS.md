# Repository Guidelines

## プロジェクト構成 / モジュール配置
- `src/app`: Next.js App Router のルート群（例: `(app)/practice`, `api/score`）。
- `src/components`: 再利用 UI（PascalCase の `*.tsx`）。
- `src/lib`: ドメイン/サービス層（例: `supabase/*`, `pronunciationScoring.ts`, `stripe.ts`）。
- `src/types`: 共有型定義。`zod` で入出力を検証。
- `tests`: Playwright テスト（`tests/api`, `tests/e2e`, `*.spec.ts`）。
- `scripts`: メンテ/移行スクリプト（`migrate-phrases.js`, `setup-database.js`）。
- `public`: 静的アセット。`data/`, `database/`, `supabase/`: SQL/設定/サンプル。

## ビルド・実行・テスト
- 開発: `npm run dev`（http://localhost:3000）。
- 本番ビルド: `npm run build` / 起動: `npm start`。
- Lint: `npm run lint`（`next/core-web-vitals` 準拠）。
- テスト一括: `npm test`。API: `npm run test:api`、E2E: `npm run test:e2e`、UI: `npm run test:ui`。
  例: `npx playwright test tests/api/api.test.ts`。

## コーディング規約・命名
- 言語: TypeScript + React（`tsconfig` は `strict`、パス別名 `@/*`）。
- インデント: 2 スペース。不要な any を避け、型は `src/types` に集約。
- コンポーネント: PascalCase（例: `WordDetailModal.tsx`）。
- 関数/変数: camelCase。ユーティリティは動詞先行（例: `getUserById`）。
- ルート/フォルダ: 小文字-kebab（App Router 規約に従う）。

## テスト方針
- フレームワーク: Playwright（`@playwright/test`）。`playwright.config.ts` の `baseURL`/`webServer` を使用。
- 配置/命名: `tests/**/*.(spec|test).ts`。API は `tests/api/*.test.ts`、画面は `tests/e2e/*.spec.ts`。
- 実行/レポート: 失敗時トレース保存（on-first-retry）、HTML レポート出力。
- 重点: 認証/課金/語彙生成の回帰検証をカバー。

## コミット & PR ガイド
- コミット: 短い命令形・英語推奨。任意で `feat:`, `fix:`, `chore:` の前置きを許可。
  例: `fix: improve frontend connectivity in auth flow`。
- PR: 目的/背景、変更点、テスト結果（スクショ歓迎）、関連 Issue を記載。破壊的変更は本文末尾に `BREAKING CHANGE:`。

## セキュリティ & 設定
- 秘密情報は `.env.local` にのみ保存（例: Stripe/Supabase/S3）。`.env*` の差分は共有前に再確認。
- 環境変数は `process.env` 経由。API ルートは `src/app/api/*` で `src/lib/apiSecurity.ts` を遵守。
- データ初期化/移行は `scripts/` と `database/`/`supabase/` の SQL を利用。
