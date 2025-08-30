# Issue #010: 監視・分析システム

**Priority**: 🟡 Medium
**Phase**: 3
**Estimated**: 3 days

## 概要
システムの安定性確保とビジネス判断のための包括的な監視・分析システムを構築する。

## 監視要件

### 1. システム監視
- [ ] アプリケーションパフォーマンス監視（APM）
- [ ] エラー追跡・アラート
- [ ] データベースパフォーマンス監視
- [ ] API レスポンス時間監視
- [ ] インフラリソース監視

### 2. ビジネス分析
- [ ] ユーザー行動追跡
- [ ] コンバージョンファネル分析
- [ ] 収益・コスト追跡
- [ ] A/Bテスト分析
- [ ] ユーザーセグメンテーション

### 3. リアルタイムダッシュボード
- [ ] システム健全性ダッシュボード
- [ ] ビジネスKPIダッシュボード
- [ ] 運用チーム向けアラート画面

## 実装詳細

### 1. APM（Application Performance Monitoring）
```typescript
// パフォーマンス追跡
class PerformanceTracker {
  static trackAPICall(endpoint: string, duration: number, status: number) {
    // レスポンス時間の記録
    // エラー率の計算
    // SLA違反の検知
  }
  
  static trackSTTPerformance(duration: number, cost: number, accuracy: number) {
    // STT処理時間・コスト効率の監視
    // 精度トレンドの追跡
  }
  
  static trackUserExperience(userId: string, action: string, timing: number) {
    // ユーザー体験の定量化
    // パフォーマンス bottleneck の特定
  }
}
```

### 2. エラー追跡システム
```typescript
interface ErrorTracking {
  captureException(error: Error, context: ErrorContext): void
  setUser(user: UserInfo): void
  addBreadcrumb(breadcrumb: Breadcrumb): void
  captureMessage(message: string, level: SeverityLevel): void
}

// エラーコンテキスト
interface ErrorContext {
  userId?: string
  sessionId: string
  userAgent: string
  url: string
  timestamp: Date
  additionalData?: Record<string, any>
}
```

### 3. ビジネス分析
```typescript
// ビジネスイベント追跡
enum BusinessEvent {
  USER_SIGNUP = 'user_signup',
  FIRST_RECORDING = 'first_recording',
  FREE_LIMIT_REACHED = 'free_limit_reached',
  UPGRADE_MODAL_SHOWN = 'upgrade_modal_shown',
  SUBSCRIPTION_STARTED = 'subscription_started',
  SUBSCRIPTION_CANCELLED = 'subscription_cancelled',
  DAILY_PRACTICE_COMPLETED = 'daily_practice_completed'
}

class BusinessAnalytics {
  static track(event: BusinessEvent, properties?: Record<string, any>) {
    // Google Analytics 4
    // Mixpanel
    // 内部分析システム
  }
}
```

### 4. コンバージョンファネル
```sql
-- ファネル分析用ビュー
CREATE VIEW conversion_funnel AS
SELECT 
  DATE(created_at) as date,
  COUNT(*) FILTER (WHERE event_type = 'page_visit') as visitors,
  COUNT(*) FILTER (WHERE event_type = 'first_recording') as tried_recording,
  COUNT(*) FILTER (WHERE event_type = 'upgrade_modal_shown') as saw_upgrade,
  COUNT(*) FILTER (WHERE event_type = 'subscription_started') as converted
FROM user_events 
GROUP BY DATE(created_at);
```

## 分析ダッシュボード

### 1. システム健全性ダッシュボード
```typescript
interface SystemHealth {
  apiResponseTimes: {
    p50: number
    p95: number 
    p99: number
  }
  
  errorRates: {
    total: number
    byEndpoint: Record<string, number>
  }
  
  databasePerformance: {
    connectionPoolUtilization: number
    slowQueries: SlowQuery[]
    lockWaits: number
  }
  
  sttServiceHealth: {
    averageProcessingTime: number
    successRate: number
    costPerSecond: number
  }
}
```

### 2. ビジネスKPIダッシュボード
```typescript
interface BusinessKPIs {
  userMetrics: {
    dailyActiveUsers: number
    monthlyActiveUsers: number
    userRetention: RetentionCohort[]
    churnRate: number
  }
  
  revenueMetrics: {
    monthlyRecurringRevenue: number
    averageRevenuePerUser: number
    customerLifetimeValue: number
    churnRevenue: number
  }
  
  conversionMetrics: {
    signupConversionRate: number
    freeToPayConversionRate: number
    upgradeFunnelMetrics: FunnelStep[]
  }
  
  engagementMetrics: {
    dailyPracticeRate: number
    averageSessionDuration: number
    pronunciationImprovementRate: number
  }
}
```

### 3. コスト分析
```sql
-- 運用コスト追跡
CREATE TABLE operational_costs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date DATE NOT NULL,
  cost_type TEXT NOT NULL, -- 'stt', 'infrastructure', 'support'
  cost_usd DECIMAL(10,4) NOT NULL,
  usage_metrics JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- コスト効率分析
CREATE VIEW cost_efficiency AS
SELECT 
  date,
  SUM(cost_usd) as total_cost,
  COUNT(DISTINCT user_id) as active_users,
  SUM(cost_usd) / COUNT(DISTINCT user_id) as cost_per_user
FROM operational_costs o
JOIN user_activity u ON o.date = u.activity_date
GROUP BY date;
```

## アラートシステム

### 1. システムアラート
```typescript
interface AlertRule {
  name: string
  condition: string
  severity: 'info' | 'warning' | 'error' | 'critical'
  notificationChannels: ('email' | 'slack' | 'sms')[]
  escalationPolicy: EscalationStep[]
}

const systemAlerts: AlertRule[] = [
  {
    name: 'API Response Time High',
    condition: 'p95_response_time > 2000ms for 5 minutes',
    severity: 'warning',
    notificationChannels: ['slack'],
    escalationPolicy: [
      { delay: '5m', channels: ['email'] },
      { delay: '15m', channels: ['sms'] }
    ]
  },
  {
    name: 'Database Connection Pool Exhausted',
    condition: 'connection_pool_utilization > 90% for 2 minutes',
    severity: 'critical',
    notificationChannels: ['slack', 'sms'],
    escalationPolicy: []
  }
]
```

### 2. ビジネスアラート
```typescript
const businessAlerts: AlertRule[] = [
  {
    name: 'Conversion Rate Drop',
    condition: 'daily_conversion_rate < 10% for 2 days',
    severity: 'warning',
    notificationChannels: ['email'],
    escalationPolicy: []
  },
  {
    name: 'High Churn Rate',
    condition: 'weekly_churn_rate > 15%',
    severity: 'error', 
    notificationChannels: ['email', 'slack'],
    escalationPolicy: []
  }
]
```

## 分析ツールスタック

### 1. 技術監視
```typescript
const monitoringStack = {
  apm: 'Vercel Analytics + Custom metrics',
  errorTracking: 'Sentry',
  uptime: 'Uptime Robot',
  logs: 'Vercel Logs + Supabase Logs',
  metrics: 'Custom metrics API'
}
```

### 2. ビジネス分析
```typescript
const analyticsStack = {
  webAnalytics: 'Google Analytics 4',
  productAnalytics: 'Mixpanel or Amplitude',
  heatmaps: 'Hotjar (optional)',
  abTesting: 'Custom A/B test framework',
  dashboards: 'Custom React dashboard'
}
```

### 3. データパイプライン
```sql
-- 分析用データマート
CREATE SCHEMA analytics;

-- ユーザーアクティビティ集約
CREATE TABLE analytics.daily_user_metrics AS
SELECT 
  user_id,
  date,
  practice_sessions,
  average_score,
  subscription_status,
  revenue_attributed
FROM daily_activity_summary;

-- コンバージョンイベント
CREATE TABLE analytics.conversion_events AS  
SELECT
  user_id,
  event_type,
  event_timestamp,
  conversion_value,
  attribution_channel
FROM user_events
WHERE event_type IN ('signup', 'first_practice', 'subscription_start');
```

## 成功基準
- [ ] システム障害を3分以内に検知・通知
- [ ] ビジネスKPIがリアルタイムで把握可能
- [ ] データドリブンな改善施策を月2回以上実施
- [ ] システム稼働率99.9%以上を継続監視
- [ ] コスト効率を10%改善

## 関連Issue
- #009 (セキュリティ強化)
- #011 (データ分析)
- #012 (パフォーマンス最適化)