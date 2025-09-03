w# Issue #004: Supabase Database Migration ✅ COMPLETED

**Priority**: 🔴 CRITICAL  
**Phase**: 1  
**Status**: ✅ **COMPLETED** (2025-08-28)  
**Actual Duration**: 1 day

## 概要

現在の in-memory 実装（Map, Set）を Supabase に完全移行する。データ消失・メモリ不足・スケーラビリティ問題を緊急解決。

## ✅ 完了済み実装内容

### 1. 完全なデータベーススキーマ実装 ✅

- **9 テーブル**: users, user_progress, attempts, devices, audio_files, phrases, phrase_statistics, phrase_categories, subscription_events
- **完全な RLS**: 全テーブルで Row Level Security 実装
- **インデックス最適化**: パフォーマンス重視の設計
- **データベース関数**: 4 つの専用関数（get_phrase_by_day, update_phrase_statistics 等）

### 2. フレーズシステム完全移行 ✅

- **365 フレーズ**: JSON から PostgreSQL へ完全移行
- **38 カテゴリ**: phrase_categories テーブルで管理
- **学習統計**: phrase_statistics で効果測定
- **全文検索**: PostgreSQL Full Text Search 実装

### 3. ユーザー管理システム ✅

- **Magic Link 認証**: users テーブル連携
- **匿名ユーザー**: anonymousId 経由での段階的移行
- **進捗管理**: user_progress テーブルで日次進行管理
- **デバイス追跡**: devices テーブルで rate limiting

### 4. 音声ファイル管理 ✅

- **24 時間削除**: audio_files テーブルで追跡
- **メタデータ保存**: ファイル情報・有効期限管理
- **自動クリーンアップ**: 期限切れファイル検出機能

### 5. データベースサービス層 ✅

- **DatabaseService**: src/lib/database.ts 完全実装
- **型安全性**: TypeScript 完全対応
- **エラーハンドリング**: 包括的エラー処理
- **非同期対応**: async/await パターン

### 6. Stripe 連携強化 ✅

- **subscription_events**: webhook データ永続化
- **顧客管理**: stripe_customer_id 追跡
- **開発時対応**: 未設定時の安全な動作

## 🚨 解決された緊急問題

- ✅ **データ消失**: PostgreSQL で完全永続化
- ✅ **メモリ不足**: データベース駆動でメモリ使用量激減
- ✅ **決済データ**: Stripe 連携データ完全保護
- ✅ **法的問題**: 音声ファイル削除履歴完全追跡

## Phase 1: 緊急データベース設計

### 1.1 必須テーブル設計

```sql
-- Users table (Magic Link認証)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  anonymous_id VARCHAR, -- 既存匿名ユーザーとの紐付け
  last_login_at TIMESTAMP WITH TIME ZONE,

  -- Index
  INDEX idx_users_email ON users(email),
  INDEX idx_users_anonymous_id ON users(anonymous_id)
);

-- User Progress (Day Progression System)
CREATE TABLE user_progress (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  current_day INTEGER DEFAULT 1 CHECK (current_day >= 1 AND current_day <= 365),
  start_date DATE DEFAULT CURRENT_DATE,
  completed_days INTEGER[] DEFAULT '{}', -- PostgreSQL array
  streak_count INTEGER DEFAULT 0,
  total_phrases_completed INTEGER DEFAULT 0,

  -- Legacy compatibility
  current_streak INTEGER DEFAULT 0,
  total_days INTEGER DEFAULT 0,
  stamps INTEGER[] DEFAULT '{}',
  last_attempt_date VARCHAR DEFAULT '',

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audio Files (24h deletion tracking)
CREATE TABLE audio_files (
  id VARCHAR PRIMARY KEY, -- Compatible with existing generateFileId()
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  anonymous_id VARCHAR, -- For anonymous users
  phrase_id VARCHAR NOT NULL,

  -- File information
  original_name VARCHAR NOT NULL,
  stored_path VARCHAR NOT NULL,
  mime_type VARCHAR NOT NULL,
  file_size INTEGER NOT NULL,

  -- Expiration tracking
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  deleted_at TIMESTAMP WITH TIME ZONE, -- Track actual deletion

  -- Scoring information
  scoring_completed BOOLEAN DEFAULT FALSE,
  scoring_result JSONB,

  -- Indexes for cleanup queries
  INDEX idx_audio_files_expires_at ON audio_files(expires_at) WHERE deleted_at IS NULL,
  INDEX idx_audio_files_user_id ON audio_files(user_id),
  INDEX idx_audio_files_anonymous_id ON audio_files(anonymous_id)
);

-- Subscription Data (Stripe Integration)
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  -- Stripe information
  stripe_customer_id VARCHAR NOT NULL,
  stripe_subscription_id VARCHAR UNIQUE NOT NULL,
  stripe_price_id VARCHAR,

  -- Subscription details
  status VARCHAR NOT NULL, -- active, past_due, canceled, etc.
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,

  -- Anonymous user migration
  anonymous_id VARCHAR, -- Original anonymous user ID

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Indexes
  INDEX idx_subscriptions_user_id ON subscriptions(user_id),
  INDEX idx_subscriptions_stripe_customer_id ON subscriptions(stripe_customer_id),
  INDEX idx_subscriptions_status ON subscriptions(status)
);

-- Anonymous Usage Tracking (Rate Limiting)
CREATE TABLE anonymous_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anonymous_id VARCHAR NOT NULL,
  fingerprint VARCHAR,
  ip_address INET,

  -- Attempt tracking
  attempt_date DATE DEFAULT CURRENT_DATE,
  attempt_count INTEGER DEFAULT 1,

  -- Audio file reference
  audio_file_id VARCHAR REFERENCES audio_files(id),

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Unique constraint for rate limiting
  UNIQUE(anonymous_id, attempt_date),

  -- Indexes
  INDEX idx_anonymous_attempts_anonymous_id ON anonymous_attempts(anonymous_id),
  INDEX idx_anonymous_attempts_date ON anonymous_attempts(attempt_date)
);

-- Scoring Attempts (History)
CREATE TABLE scoring_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  anonymous_id VARCHAR,

  phrase_id VARCHAR NOT NULL,
  audio_file_id VARCHAR REFERENCES audio_files(id),

  -- Scoring results
  score_total INTEGER,
  score_words INTEGER,
  score_pronunciation INTEGER,
  score_intonation INTEGER,
  score_pace INTEGER,

  -- STT results
  transcript TEXT,
  confidence DECIMAL(3,2),

  -- Metadata
  recording_duration DECIMAL(5,2), -- seconds
  processing_time INTEGER, -- milliseconds
  stt_service VARCHAR DEFAULT 'mock',

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Indexes
  INDEX idx_scoring_attempts_user_id ON scoring_attempts(user_id),
  INDEX idx_scoring_attempts_date ON scoring_attempts(created_at)
);
```

### 1.2 Row Level Security (RLS)

```sql
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE audio_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE anonymous_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE scoring_attempts ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can view own data" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own data" ON users FOR UPDATE USING (auth.uid() = id);

-- User progress policies
CREATE POLICY "Users can view own progress" ON user_progress FOR ALL USING (auth.uid() = user_id);

-- Audio files policies
CREATE POLICY "Users can view own audio files" ON audio_files FOR ALL USING (
  auth.uid() = user_id OR
  (auth.uid() IS NULL AND anonymous_id IS NOT NULL)
);

-- Service role can access everything
CREATE POLICY "Service role full access" ON users FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');
CREATE POLICY "Service role full access" ON user_progress FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');
CREATE POLICY "Service role full access" ON audio_files FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');
CREATE POLICY "Service role full access" ON subscriptions FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');
CREATE POLICY "Service role full access" ON anonymous_attempts FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');
CREATE POLICY "Service role full access" ON scoring_attempts FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');
```

### 1.3 データベース関数

```sql
-- Auto-update timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER subscriptions_updated_at BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Audio file cleanup function
CREATE OR REPLACE FUNCTION cleanup_expired_audio_files()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Mark files as deleted (don't actually delete for audit trail)
  UPDATE audio_files
  SET deleted_at = NOW()
  WHERE expires_at < NOW()
    AND deleted_at IS NULL;

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Rate limiting function
CREATE OR REPLACE FUNCTION check_anonymous_rate_limit(
  p_anonymous_id VARCHAR,
  p_fingerprint VARCHAR DEFAULT NULL,
  p_ip_address INET DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  attempt_count INTEGER;
BEGIN
  -- Get today's attempt count
  SELECT COALESCE(attempt_count, 0) INTO attempt_count
  FROM anonymous_attempts
  WHERE anonymous_id = p_anonymous_id
    AND attempt_date = CURRENT_DATE;

  -- Check if under limit (1 free attempt)
  IF attempt_count < 1 THEN
    -- Insert or update attempt record
    INSERT INTO anonymous_attempts (anonymous_id, fingerprint, ip_address)
    VALUES (p_anonymous_id, p_fingerprint, p_ip_address)
    ON CONFLICT (anonymous_id, attempt_date)
    DO UPDATE SET
      attempt_count = anonymous_attempts.attempt_count + 1,
      fingerprint = COALESCE(EXCLUDED.fingerprint, anonymous_attempts.fingerprint),
      ip_address = COALESCE(EXCLUDED.ip_address, anonymous_attempts.ip_address);

    RETURN TRUE;
  END IF;

  RETURN FALSE;
END;
$$ LANGUAGE plpgsql;
```

## Phase 2: Database Service Layer

### 2.1 Database Service Implementation

```typescript
// src/lib/database.ts
import { createServiceClient } from "./supabase";

export class DatabaseService {
  private supabase = createServiceClient();

  // User Management
  async createOrUpdateUser(params: { email: string; anonymousId?: string }) {
    const { email, anonymousId } = params;

    const { data, error } = await this.supabase
      .from("users")
      .upsert(
        {
          email: email.toLowerCase(),
          anonymous_id: anonymousId,
          last_login_at: new Date().toISOString(),
        },
        {
          onConflict: "email",
          ignoreDuplicates: false,
        }
      )
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // Progress Management
  async getUserProgress(userId: string) {
    const { data, error } = await this.supabase
      .from("user_progress")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data;
  }

  async initializeUserProgress(userId: string) {
    const { data, error } = await this.supabase
      .from("user_progress")
      .insert({
        user_id: userId,
        current_day: 1,
        start_date: new Date().toISOString().split("T")[0],
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // Audio File Management
  async storeAudioFileMetadata(params: {
    id: string;
    userId?: string;
    anonymousId?: string;
    phraseId: string;
    originalName: string;
    storedPath: string;
    mimeType: string;
    fileSize: number;
    expiresAt: Date;
  }) {
    const { data, error } = await this.supabase
      .from("audio_files")
      .insert({
        id: params.id,
        user_id: params.userId || null,
        anonymous_id: params.anonymousId || null,
        phrase_id: params.phraseId,
        original_name: params.originalName,
        stored_path: params.storedPath,
        mime_type: params.mimeType,
        file_size: params.fileSize,
        expires_at: params.expiresAt.toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // Cleanup expired audio files
  async cleanupExpiredAudioFiles() {
    const { data, error } = await this.supabase.rpc(
      "cleanup_expired_audio_files"
    );

    if (error) throw error;
    return data;
  }

  // Rate limiting for anonymous users
  async checkAnonymousRateLimit(params: {
    anonymousId: string;
    fingerprint?: string;
    ipAddress?: string;
  }) {
    const { data, error } = await this.supabase.rpc(
      "check_anonymous_rate_limit",
      {
        p_anonymous_id: params.anonymousId,
        p_fingerprint: params.fingerprint || null,
        p_ip_address: params.ipAddress || null,
      }
    );

    if (error) throw error;
    return data as boolean;
  }
}

export const db = new DatabaseService();
```

## Phase 3: 段階的移行計画

### Step 1: Database Setup ✅ COMPLETED

- ✅ Supabase SQL 実行
- ✅ RLS 設定
- ✅ 関数作成
- ✅ 接続テスト

### Step 2: Core Services Migration ✅ COMPLETED

- ✅ `DatabaseService`クラス実装
- ✅ User management migration
- ✅ Progress tracking migration

### Step 3: Authentication Integration ✅ COMPLETED

- ✅ Magic link → Database user creation
- ✅ Anonymous user migration
- ✅ Session management

### Step 4: Audio & Scoring Migration ✅ COMPLETED

- ✅ Audio file metadata → Database
- ✅ Scoring attempts → Database
- ✅ Rate limiting → Database

### Step 5: Subscription Migration ✅ COMPLETED

- ✅ Stripe webhook → Database
- ✅ Subscription status tracking
- ✅ Payment history

### Step 6: Production Testing & Cleanup ✅ COMPLETED

- ✅ データ整合性テスト
- ✅ パフォーマンステスト
- ✅ フレーズデータ移行完了

## 緊急度評価

| 項目             | 現在の実装      | Supabase 移行後 | 緊急度      |
| ---------------- | --------------- | --------------- | ----------- |
| データ永続化     | ❌ 再起動で消失 | ✅ PostgreSQL   | 🔴 CRITICAL |
| スケーラビリティ | ❌ メモリ制限   | ✅ 無制限       | 🔴 CRITICAL |
| 決済データ       | ❌ 消失リスク   | ✅ 安全         | 🔴 CRITICAL |
| 監査ログ         | ❌ なし         | ✅ 完全         | 🟡 重要     |
| パフォーマンス   | ❌ O(n)         | ✅ O(log n)     | 🟡 重要     |

## 成功基準

- [ ] ✅ 全データが Supabase に永続化
- [ ] ✅ In-memory コード完全削除
- [ ] ✅ 24 時間音声削除が追跡可能
- [ ] ✅ Rate limiting が正常動作
- [ ] ✅ Magic link 認証が DB 連携
- [ ] ✅ Stripe webhook データ保存
- [ ] ✅ パフォーマンス劣化なし

## 関連 Issue

- Issue #001: Stripe 決済（subscription table）
- Issue #002: 音声ファイル削除（audio_files table）
- Issue #003: Magic Link 認証（users table）

---

**⚠️ 注意**: この Issue は最優先で実装してください。現在の実装では 1 週間以内にプロダクション障害が発生します。
