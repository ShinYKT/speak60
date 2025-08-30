# Speak60 運用開始準備 TODO リスト

**最終更新**: 2025-08-28
**ステータス**: 技術実装完了 → 運用準備フェーズ

## 📋 実装完了済み ✅
- 🎯 コア機能（音声録音・STT・スコアリング・365日フレーズ）
- 💳 決済・サブスクリプション（Stripe + 返金システム）
- 🔐 セキュリティ・プライバシー（GDPR準拠・暗号化）
- 👤 認証・ユーザー管理（Supabase Auth）
- 📊 管理・データベース

## 🚀 運用開始準備項目

### Phase 1: 外部サービス設定（1-2日）

#### 1.1 Stripe設定 🔴 必須
- [ ] Stripe本番アカウント作成・設定
- [ ] 料金プラン作成（¥100/月のサブスクリプション）
- [ ] Webhook URL設定（speak60.app/api/stripe/webhook）
- [ ] 本番用Stripe Secret Key取得・設定
- [ ] テスト決済の実施・確認

#### 1.2 Supabase本番設定 🔴 必須
- [ ] 本番Supabaseプロジェクト作成
- [ ] データベースマイグレーション実行
  ```bash
  npx supabase db push --linked
  ```
- [ ] RLS（Row Level Security）ポリシー確認
- [ ] 本番用API Key取得・設定

#### 1.3 STTサービス設定 🔴 必須
**推奨: Google Cloud STT（従量課金・高精度）**
- [ ] Google Cloud プロジェクト作成
- [ ] Cloud STT API有効化
- [ ] サービスアカウント作成・認証キー取得
- [ ] 環境変数GOOGLE_CLOUD_STT_API_KEY設定

**代替案: AssemblyAI, Rev.ai, Azure STT**

### Phase 2: インフラ・デプロイ設定（1日）

#### 2.1 Vercelデプロイ 🔴 必須
- [ ] Vercelプロジェクト作成
- [ ] GitHubリポジトリ連携
- [ ] 本番用環境変数設定
  ```
  NEXT_PUBLIC_SUPABASE_URL=...
  SUPABASE_SERVICE_ROLE_KEY=...
  STRIPE_SECRET_KEY=...
  STRIPE_WEBHOOK_SECRET=...
  GOOGLE_CLOUD_STT_API_KEY=...
  ADMIN_SECRET=...
  ENCRYPTION_MASTER_KEY=...
  ```
- [ ] ビルド・デプロイ実行

#### 2.2 ドメイン設定 🔴 必須
- [ ] speak60.appドメインをVercelに設定
- [ ] cdn.speak60.appサブドメイン設定（R2用）
- [ ] SSL証明書自動設定確認
- [ ] DNS設定確認・伝播待ち

#### 2.3 メール設定 🟡 重要
**推奨: Gmail + App Passwords（無料）**
- [ ] Gmail アカウント準備（speak60.app@gmail.com など）
- [ ] 2段階認証有効化
- [ ] App Password生成
- [ ] 環境変数設定:
  ```
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=587
  SMTP_USER=speak60.app@gmail.com
  SMTP_PASSWORD=[App Password]
  ```

**代替案:**
- Cloudflare Email Routing（転送のみ・無料）
- Resend（開発者向け・月3,000通無料）
- SendGrid（月100通無料）

### Phase 3: コンテンツ・ストレージ設定（1日）

#### 3.1 R2ストレージ設定 🔴 必須
- [ ] Cloudflare R2バケット確認
- [ ] 365日分音声ファイル最終アップロード
- [ ] CDN設定（cdn.speak60.app）
- [ ] CORS設定確認
- [ ] ファイルアクセス権限テスト

#### 3.2 音声コンテンツ確認 🟡 重要
- [ ] LJ Speechデータセット音声品質確認
- [ ] phrases.json データ最終確認
- [ ] 音声ファイル命名規則統一確認
- [ ] サンプル再生テスト

### Phase 4: テスト・品質保証（1日）

#### 4.1 機能テスト 🔴 必須
- [ ] ユーザー登録・認証テスト
- [ ] 音声録音・アップロードテスト
- [ ] 発音スコアリングテスト
- [ ] サブスクリプション購入テスト
- [ ] 返金処理テスト
- [ ] セキュリティ機能テスト

#### 4.2 パフォーマンステスト 🟡 重要
- [ ] ページ読み込み速度確認
- [ ] 音声処理時間測定
- [ ] 同時接続テスト
- [ ] モバイル対応確認

### Phase 5: 法的・コンプライアンス準備（1日）

#### 5.1 法的文書 🔴 必須
- [ ] プライバシーポリシー最終確認
- [ ] 利用規約最終確認
- [ ] 特定商取引法に基づく表示作成
- [ ] GDPR要件最終確認

#### 5.2 監視・分析設定 🟡 重要
- [ ] Vercel Analytics設定
- [ ] Sentry エラー監視設定
- [ ] セキュリティ監視アラート設定
- [ ] バックアップ戦略確認

### Phase 6: ソフトローンチ（1週間）

#### 6.1 限定公開テスト 🔴 必須
- [ ] テストユーザー10-20名招待
- [ ] フィードバック収集
- [ ] 発見された問題の修正
- [ ] パフォーマンス最適化

#### 6.2 最終準備 🔴 必須
- [ ] サポート体制整備
- [ ] 障害対応手順書作成
- [ ] 料金体系最終確認
- [ ] マーケティング準備

## 📞 サポート・問い合わせ対応

### 推奨メール構成（コスト最小化）
1. **メイン**: Gmail（無料・App Password使用）
2. **転送**: Cloudflare Email Routing（無料）
3. **送信**: 同じGmailアカウント

### 設定例
```
メイン受信: info@speak60.app → Gmail転送
サポート: support@speak60.app → 同じGmail
システム: system@speak60.app → 同じGmail
```

## 🎯 優先順位

### 🔴 **最優先（運用開始に必須）**
- Stripe本番設定
- STTサービス設定  
- Vercelデプロイ
- ドメイン設定

### 🟡 **重要（品質・UX向上）**
- メール設定
- 監視・分析
- パフォーマンス最適化

### 🟢 **推奨（運用改善）**
- 詳細分析ツール
- 高度な監視
- A/Bテスト環境

## 📈 運用開始スケジュール目安

- **Week 1**: Phase 1-2（外部サービス・インフラ）
- **Week 2**: Phase 3-4（コンテンツ・テスト）  
- **Week 3**: Phase 5（法的準備・監視設定）
- **Week 4**: Phase 6（ソフトローンチ）
- **Week 5**: 正式サービス開始

---
**次のアクション**: どのPhaseから開始するか決定してください！