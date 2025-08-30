# 🧪 Stripe ローカルテスト完全ガイド

## 📋 事前準備チェックリスト

### 1. Stripeアカウント設定
- [ ] Stripeアカウント作成完了
- [ ] ダッシュボードアクセス確認
- [ ] テストモードON確認

## 🔑 Step 1: テストAPIキーの設定

### 1.1 Stripe Dashboardから取得
1. https://dashboard.stripe.com/test/apikeys にアクセス
2. 以下をコピー：
   - **公開可能キー**: `pk_test_...`
   - **シークレットキー**: `sk_test_...`

### 1.2 `.env.local`を更新
```bash
# .env.localファイルを編集
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_あなたのテスト公開キー
STRIPE_SECRET_KEY=sk_test_あなたのテストシークレットキー
```

## 💳 Step 2: テスト商品の作成

### 2.1 Stripe Dashboardで商品作成
1. https://dashboard.stripe.com/test/products にアクセス
2. 「商品を追加」をクリック
3. 以下の設定で作成：
   ```
   商品名: Speak60 月額プラン
   説明: 毎日の英語発音練習
   価格: ¥100
   課金: 定期的
   請求期間: 月次
   ```
4. 作成後、価格ID（`price_...`）をコピー

### 2.2 価格IDを設定
```bash
# src/lib/stripe.ts を編集して価格IDを設定
const PRICE_ID = 'price_YOUR_TEST_PRICE_ID' # ここに価格IDを設定
```

## 🔌 Step 3: Stripe CLI インストール & Webhook設定

### 3.1 Stripe CLIインストール
```bash
# Mac (Homebrew)
brew install stripe/stripe-cli/stripe

# 確認
stripe --version
```

### 3.2 Stripe CLIログイン
```bash
stripe login
# ブラウザが開くので承認
```

### 3.3 Webhookリスナー起動
```bash
# 別のターミナルで実行（開発サーバーと同時に動かす）
stripe listen --forward-to localhost:3001/api/stripe/webhook

# 出力例:
# > Ready! Your webhook signing secret is whsec_xxxxx
# このwhsec_xxxxxをコピー！
```

### 3.4 Webhook Secretを設定
```bash
# .env.localを更新
STRIPE_WEBHOOK_SECRET=whsec_コピーしたWebhookシークレット
```

## 🚀 Step 4: 開発サーバー起動

### 4.1 サーバー再起動
```bash
# 既存のサーバーを停止（Ctrl+C）して再起動
npm run dev
```

### 4.2 アプリケーションにアクセス
```
http://localhost:3001
```

## 🧪 Step 5: テストシナリオ実行

### テスト1: サブスクリプション購入
1. アプリケーションにアクセス
2. 「今すぐ始める」をクリック
3. テストカード情報を入力：
   ```
   カード番号: 4242 4242 4242 4242
   有効期限: 12/34（未来の任意の日付）
   CVC: 123（任意の3桁）
   郵便番号: 12345（任意）
   ```
4. 購入完了確認

### テスト2: Webhook受信確認
```bash
# stripe listen のターミナルで以下が表示されることを確認
2025-08-28 12:00:00   --> payment_intent.succeeded [evt_...]
2025-08-28 12:00:01   --> checkout.session.completed [evt_...]
2025-08-28 12:00:02   <-- [200] POST http://localhost:3001/api/stripe/webhook
```

### テスト3: 返金処理
1. マイページ → サブスクリプション管理
2. 「返金をリクエスト」
3. 返金理由を選択
4. 返金処理確認

### テスト4: サブスクリプションキャンセル
1. マイページ → サブスクリプション管理
2. 「プランをキャンセル」
3. キャンセル理由を選択
4. キャンセル確認

## 📊 Step 6: Stripeダッシュボードで確認

### 6.1 支払い確認
https://dashboard.stripe.com/test/payments
- 支払い一覧に表示確認
- ステータス「成功」確認

### 6.2 サブスクリプション確認
https://dashboard.stripe.com/test/subscriptions
- サブスクリプション作成確認
- ステータス確認

### 6.3 Webhook確認
https://dashboard.stripe.com/test/webhooks
- イベント配信成功確認
- レスポンス200確認

## 🔍 テストカード一覧

| シナリオ | カード番号 | 結果 |
|---------|-----------|------|
| **成功** | 4242 4242 4242 4242 | 支払い成功 |
| **要認証** | 4000 0025 0000 3155 | 3Dセキュア認証 |
| **拒否** | 4000 0000 0000 9995 | カード拒否 |
| **期限切れ** | 4000 0000 0000 0069 | 有効期限エラー |
| **資金不足** | 4000 0000 0000 9995 | 残高不足 |

## ⚠️ トラブルシューティング

### 問題1: Webhook受信されない
```bash
# 解決策
1. stripe listen が起動中か確認
2. ポート番号が正しいか確認（3001）
3. .env.localのWEBHOOK_SECRETが正しいか確認
```

### 問題2: 支払いが失敗する
```bash
# 解決策
1. テストモードか確認
2. APIキーがテスト用（test_）か確認
3. 価格IDが正しいか確認
```

### 問題3: サブスクリプションが作成されない
```bash
# 解決策
1. Webhookが正常に受信されているか確認
2. データベース接続を確認
3. ログでエラーを確認
```

## ✅ テスト完了チェックリスト

- [ ] サブスクリプション購入成功
- [ ] Webhook受信確認
- [ ] 返金処理成功
- [ ] キャンセル処理成功
- [ ] 支払い方法更新成功
- [ ] エラー処理確認

## 🚀 本番環境への移行準備

テストが完了したら：

1. **本番APIキー取得**
   - https://dashboard.stripe.com/apikeys
   - 本番用の公開キーとシークレットキー

2. **本番Webhook設定**
   - https://dashboard.stripe.com/webhooks
   - エンドポイント: https://speak60.app/api/stripe/webhook
   - イベント選択（必須）:
     - checkout.session.completed
     - customer.subscription.updated
     - customer.subscription.deleted
     - payment_intent.succeeded

3. **環境変数更新**
   ```bash
   # 本番用.env
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_xxx
   STRIPE_SECRET_KEY=sk_live_xxx
   STRIPE_WEBHOOK_SECRET=whsec_xxx
   ```

---

## 📞 サポート

問題が発生した場合：
1. Stripeサポート: https://support.stripe.com
2. エラーログ確認: `npm run dev`のコンソール
3. Stripe Dashboard: イベントログ確認