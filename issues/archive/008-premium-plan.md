# Issue #008: プレミアムプラン機能

**Priority**: 🟢 Low
**Phase**: 4
**Estimated**: 1.5 weeks

## 概要
月額¥100の基本プランに加えて、月額¥500のプレミアムプランを追加し、高付加価値機能を提供する。

## プレミアム機能

### 1. 無制限練習
- 日次制限なし（基本プランは1日1回+再挑戦1回）
- 過去のフレーズ復習無制限
- カスタムフレーズのアップロード・練習

### 2. 高度な分析・レポート
```typescript
interface PremiumAnalytics {
  detailedProgress: {
    phonemeAccuracy: PhonemeProgress[]
    intonationTrends: IntonationTrend[]
    fluencyImprovement: FluencyMetric[]
    weeklyReports: WeeklyReport[]
  }
  
  personalizedInsights: {
    weaknessAnalysis: string[]
    improvementSuggestions: Suggestion[]
    practiceRecommendations: Practice[]
    achievementPredictions: Prediction[]
  }
}
```

### 3. パーソナライズ学習
- AI driven コンテンツ推奨
- 個人の発音傾向に基づく特別練習
- 目標設定と達成支援
- 1対1発音コーチング（月1回15分）

### 4. 高度なUI/UX
- 音声波形・スペクトログラム表示
- 3D口形モデル（困難音素の視覚的指導）
- AR/VR対応（将来的）
- ダークモード・テーマカスタマイズ

## 実装詳細

### 1. プラン管理システム
```sql
-- プラン定義
CREATE TABLE subscription_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_monthly INTEGER NOT NULL, -- 円
  features JSONB NOT NULL,
  stripe_price_id TEXT,
  active BOOLEAN DEFAULT true
);

INSERT INTO subscription_plans VALUES 
  ('basic', 'ベーシック', 100, '{"dailyAttempts": 2, "analytics": "basic"}', 'price_basic_monthly', true),
  ('premium', 'プレミアム', 500, '{"dailyAttempts": -1, "analytics": "advanced", "coaching": true}', 'price_premium_monthly', true);
```

### 2. 機能制御システム
```typescript
class FeatureGate {
  static canAccessFeature(userPlan: string, feature: string): boolean {
    const planFeatures = {
      basic: ['daily_practice', 'basic_scoring', 'progress_tracking'],
      premium: ['unlimited_practice', 'advanced_analytics', 'personal_coaching', 'custom_content']
    }
    
    return planFeatures[userPlan]?.includes(feature) || false
  }
}
```

### 3. 高度分析システム
```typescript
// プレミアム分析サービス
class PremiumAnalytics {
  async generateWeeklyReport(userId: string): Promise<WeeklyReport> {
    // 週間学習パフォーマンス分析
    // 改善傾向の特定
    // 次週の推奨練習内容
  }
  
  async predictImprovement(userId: string): Promise<ImprovementPrediction> {
    // 機械学習モデルによる改善予測
    // 目標達成までの推定期間
    // 必要な練習量の算出
  }
}
```

### 4. コーチングシステム
```typescript
interface CoachingSession {
  id: string
  userId: string
  scheduledAt: Date
  duration: number // minutes
  focusAreas: string[]
  preparationMaterials: string[]
  sessionNotes?: string
  followUpTasks: Task[]
}
```

## UI/UX改善

### 1. プレミアム専用画面
- `src/app/premium/page.tsx` - プレミアム機能ダッシュボード
- `src/components/AdvancedAnalytics.tsx` - 高度分析表示
- `src/components/VoiceVisualization.tsx` - 音声可視化
- `src/components/CoachingScheduler.tsx` - コーチング予約

### 2. 機能ゲート
```typescript
// プレミアム機能へのアクセス制御
function PremiumFeature({ children, feature }: PremiumFeatureProps) {
  const { userPlan } = useAuth()
  
  if (!FeatureGate.canAccessFeature(userPlan, feature)) {
    return <UpgradePrompt feature={feature} />
  }
  
  return children
}
```

### 3. 音声可視化
- WebGL 3D口形モデル
- リアルタイム音素可視化
- F0パターンの美しいグラフ
- 改善前後の比較表示

## ビジネスモデル

### 価格設定根拠
- **基本プラン¥100**: STTコスト + 最小限の利益
- **プレミアム¥500**: 高付加価値サービス + コーチング人件費

### 転換戦略
- 基本プラン2週間利用後にプレミアム提案
- 具体的な改善効果をデータで示す
- 限定期間の割引キャンペーン
- 成果保証（3ヶ月で改善なしなら返金）

### 期待ROI
```
基本プラン: 月¥100 × 転換率15% × LTV 6ヶ月 = ¥90
プレミアム: 月¥500 × 転換率3% × LTV 12ヶ月 = ¥180
合計期待収益: ¥270/ユーザー
```

## 成功指標

### KPI設定
- 基本→プレミアム転換率: 目標5%
- プレミアム継続率: 目標80% (3ヶ月)
- コーチングセッション満足度: 目標4.5/5
- プレミアムユーザーの発音改善率: 目標+40%

### A/Bテスト項目
- プレミアム機能の訴求方法
- 価格表示の最適化
- 機能制限の厳密さ
- アップグレード提案のタイミング

## 成功基準
- [ ] プレミアムプランの決済・管理システムが動作
- [ ] 高度分析機能がユーザーに価値提供
- [ ] 基本プランからの転換率5%達成
- [ ] プレミアムユーザー満足度4.0以上

## 関連Issue
- #001 (Stripe決済システム)
- #006 (高度な発音採点)
- #007 (学習コンテンツ拡張)
- #009 (セキュリティ強化)