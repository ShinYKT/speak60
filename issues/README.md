# Speak60 Issues & Roadmap

## 概要
このディレクトリには、Speak60の今後の開発課題と実装計画が記載されています。

## Phase別開発計画

### Phase 1: MVP基盤 🔄 **部分完了**
- ✅ 基本的な音声録音・採点機能
- ✅ 匿名ユーザー識別システム
- ✅ 無料1回制限機能
- ✅ Supabase基盤構築
- ✅ 365日カリキュラム構造設計
- ✅ 5声音声システム設計（Nova, Shimmer, Echo, Fable, Onyx）
- 🔴 [#011 レッスンモーダル修正](./011-lesson-modal-fix.md) 🔴 High (0.5 days)
- ⏸️ [#012 365日フレーズシステム](./012-365-phrase-system.md) 🟡 Medium (3 days) *フレーズデータ待ち*
- 🟡 [#013 日付ベース進行システム](./013-day-progression-system.md) 🟡 Medium (2 days)

### Phase 2: 課金システム 🔴 **最優先**
- [#001 Stripe決済システム](./001-stripe-payment-system.md) 🔴 High (1 week)
- [#002 7日間返金システム](./002-refund-system.md) 🟡 Medium (3 days)
- [#003 サブスクリプション管理](./003-subscription-management.md) 🟡 Medium (4 days)

### Phase 3: システム強化 🟡 **重要**
- [#004 ユーザー認証システム](./004-user-authentication.md) 🟡 Medium (3 days)
- [#005 実STTサービス統合](./005-real-stt-integration.md) 🟢 Low (2 days)
- [#009 セキュリティ強化](./009-security-hardening.md) 🟡 Medium (4 days)
- [#010 監視・分析システム](./010-monitoring-analytics.md) 🟡 Medium (3 days)

### Phase 4: 機能拡張 🟢 **将来的**
- [#006 高度な発音採点システム](./006-advanced-scoring.md) 🟢 Low (1 week)
- [#007 学習コンテンツ拡張](./007-content-expansion.md) 🟢 Low (2 weeks)
- [#008 プレミアムプラン機能](./008-premium-plan.md) 🟢 Low (1.5 weeks)

## 優先度説明

### 🔴 High Priority
ビジネス成功に不可欠な機能。Phase 2で最優先実装。

### 🟡 Medium Priority  
サービス品質・信頼性に重要な機能。Phase 3で実装。

### 🟢 Low Priority
付加価値・差別化のための機能。Phase 4で実装。

## 依存関係

```mermaid
graph TD
    A[#001 Stripe決済] --> B[#002 返金システム]
    A --> C[#003 サブスクリプション管理]
    A --> D[#004 ユーザー認証]
    
    D --> E[#009 セキュリティ強化]
    
    F[#005 STT統合] --> G[#006 高度採点]
    G --> H[#008 プレミアムプラン]
    
    I[#007 コンテンツ拡張] --> H
    
    J[#010 監視・分析] --> K[全体最適化]
```

## 推奨実装順序

### 📅 **即座対応** (Phase 1 完了)
1. **#011 レッスンモーダル修正** (0.5 days) 🔴 - 現在動かない機能の修正
2. **#013 日付ベース進行システム** (2 days) 🟡 - 365日学習の基盤
3. **#012 365日フレーズシステム** (3 days) 🟡 - *ユーザーフレーズデータ待ち*

### Week 1-2: Phase 2 Core
4. **#001 Stripe決済システム** (1 week) 🔴
5. **#002 返金システム** (3 days) 🟡

### Week 3: Phase 2 Complete  
6. **#003 サブスクリプション管理** (4 days) 🟡
7. **#004 ユーザー認証** (3 days) 🟡

### Week 4-5: Phase 3 Security & Monitoring
5. **#009 セキュリティ強化** (4 days) 🟡
6. **#010 監視・分析システム** (3 days) 🟡
7. **#005 STT統合** (2 days) 🟢

### Week 6+: Phase 4 Enhancement
8. **#006 高度採点システム** (1 week) 🟢
9. **#007 コンテンツ拡張** (2 weeks) 🟢
10. **#008 プレミアムプラン** (1.5 weeks) 🟢

## 成功基準

### Phase 2完了時
- 月額100円サブスクリプション課金が動作
- 無料→有料転換率10%達成
- 返金システムが完全自動化

### Phase 3完了時
- セキュリティ監査合格
- システム稼働率99.9%
- ユーザー認証が完全統合

### Phase 4完了時
- プレミアムプラン転換率5%
- コンテンツライブラリ30日分
- 高度分析機能提供

## 見積もり総計

- **Phase 2**: 2.4 weeks (約18日)
- **Phase 3**: 1.6 weeks (約12日) 
- **Phase 4**: 4.5 weeks (約34日)
- **合計**: 8.5 weeks (約64日 = 約3ヶ月)

## 次のアクション

### 🎯 **最優先**
1. **#011 レッスンモーダル修正** - 現在のアプリが動かない問題を解決
2. **#013 日付ベース進行システム** - 365日学習の基盤実装

### ⏸️ **待機中**  
3. **#012 365日フレーズシステム** - ユーザーからのフレーズデータ提供待ち

### 📈 **ビジネス展開**
4. **#001 Stripe決済システム** - 収益化開始
5. Stripeアカウント作成・設定
6. 課金モーダルUI設計・実装

---

*最終更新: 2024年8月*
*次回レビュー: Phase 2完了後*