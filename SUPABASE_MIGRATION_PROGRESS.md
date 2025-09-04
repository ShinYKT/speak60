# Supabase依存の完全削除進捗状況

## 概要
このドキュメントは、Speak60プロジェクトからSupabaseへの依存を完全に取り除くための作業進捗を記録するものです。

## 完了したタスク

### 1. データベース接続の切り替え
- ✓ Prismaを使用したPostgreSQL接続の設定を行う
- ✓ Prismaスキーマファイルの作成・更新
- ✓ データベース接続設定のテスト

### 2. Supabaseクライアントの削除
- ✓ `src/lib/supabase-admin.ts`の削除
- ✓ `src/lib/supabase-client.ts`の削除
- ✓ これらのファイルを参照している箇所の修正

### 3. APIルートの更新
- ✓ `/src/app/api/`以下の各ルートファイルを確認
- ✓ SupabaseクエリをPrismaクエリに置き換え
- ✓ APIエンドポイントのテスト

### 4. 認証システムの変更
- ✓ `src/lib/auth-options.ts`をSupabase非依存に変更
- ✓ next-authの設定をPrismaベースに変更
- ✓ 認証フローのテスト

## 進行中のタスク

### 5. セッション管理の更新
- [ ] SupabaseセッションをPrismaベースのセッションに変更
- [ ] セッション管理ロジックの書き換え
- [ ] セッションの保存・取得機能のテスト

### 6. データベースサービスの移行
- [ ] `src/lib/database.ts`をPrismaを使用するように書き換え
- [ ] 現在のSupabaseクエリをPrismaクエリに変換
- [ ] データベース操作のテスト

## 未着手のタスク

### 7. ユーザー管理の移行
- [ ] usersテーブルをPrismaモデルに移行
- [ ] ユーザー関連のCRUD操作をPrismaベースに変更
- [ ] ユーザーデータの移行スクリプト作成

### 8. サブスクリプションモデルの更新
- [ ] subscriptionsテーブルをPrismaモデルに移行
- [ ] サブスクリプション関連のCRUD操作をPrismaベースに変更
- [ ] サブスクリプションデータの移行スクリプト作成

### 9. 認証関連フックの更新
- [ ] `src/hooks/useSubscription.ts`をPrismaベースに変更
- [ ] 認証状態の管理をPrismaベースに変更
- [ ] フックの動作テスト

### 10. 環境変数の更新
- [ ] Supabase関連の環境変数を削除
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Prisma用の環境変数を追加
  - `DATABASE_URL`
- [ ] `.env.example`ファイルの更新

### 11. ミドルウェアの変更
- [ ] `middleware.ts`をSupabase非依存に変更
- [ ] 認証チェックロジックをPrismaベースに変更
- [ ] ミドルウェアのテスト

### 12. セキュリティモジュールの更新
- [ ] `src/lib/apiSecurity.ts`をSupabase非依存に変更
- [ ] `src/middleware/security.ts`をSupabase非依存に変更
- [ ] セキュリティチェックのテスト

### 13. テストの更新
- [ ] Supabase依存のテストをPrismaベースに変更
- [ ] 新しいテストケースの追加
- [ ] 既存テストの実行確認

### 14. 型定義の更新
- [ ] `src/types/database.types.ts`をPrismaスキーマに合わせて更新
- [ ] 不要な型定義の削除
- [ ] 型定義の整合性チェック

### 15. コンテキストの更新
- [ ] `src/contexts/AppContext.tsx`をSupabase非依存に変更
- [ ] 認証状態の管理をPrismaベースに変更
- [ ] コンテキストの動作テスト

### 16. フロントエンドコンポーネントの更新
- [ ] Supabaseクエリを使用するコンポーネントを特定
- [ ] これらのコンポーネントをPrismaベースに変更
- [ ] コンポーネントの動作テスト

### 17. 依存関係の更新
- [ ] `package.json`から@supabase関連パッケージを削除
  - `@supabase/supabase-js`
  - `@supabase/ssr`
  - `@supabase/auth-helpers-nextjs`
- [ ] Prisma関連パッケージの追加
  - `@prisma/client`
  - `prisma` (devDependencies)
- [ ] 不要な依存関係のクリーンアップ

### 18. データベーススキーマの移行
- [ ] 現在のSupabaseスキーマをPostgreSQLスキーマに変換
- [ ] Prismaマイグレーションファイルの作成
- [ ] データ移行スクリプトの作成と実行

### 19. デプロイメント設定の更新
- [ ] Vercelの環境変数を更新
- [ ] データベース接続設定を更新
- [ ] デプロイメントプロセスのテスト

### 20. ドキュメントの更新
- [ ] Supabase関連のドキュメントをPrismaベースに更新
- [ ] READMEファイルの更新
- [ ] 設定ドキュメントの更新

## 備考
このプロジェクトはNext.js 14 + TypeScript + Tailwind CSSで構築されており、認証にnext-auth、データベースにPrismaを使用するように変更します。