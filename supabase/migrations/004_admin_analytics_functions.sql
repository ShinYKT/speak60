-- migrations/004_admin_analytics_functions.sql

-- 1. Main KPI aggregation function
CREATE OR REPLACE FUNCTION get_admin_analytics_kpis()
RETURNS TABLE (
  total_users BIGINT,
  active_subscriptions BIGINT,
  total_scoring_attempts BIGINT,
  monthly_conversion_rate REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM auth.users) AS total_users,
    (SELECT COUNT(*) FROM public.subscriptions WHERE status = 'active' OR status = 'trialing') AS active_subscriptions,
    (SELECT COUNT(*) FROM public.scoring_attempts) AS total_scoring_attempts,
    (
      SELECT 
        CASE 
          WHEN (SELECT COUNT(*) FROM auth.users WHERE created_at >= date_trunc('month', now())) = 0 THEN 0
          ELSE 
            (
              (SELECT COUNT(DISTINCT user_id) FROM public.subscriptions WHERE created_at >= date_trunc('month', now()))::REAL /
              (SELECT COUNT(*) FROM auth.users WHERE created_at >= date_trunc('month', now()))::REAL
            ) * 100
        END
    ) AS monthly_conversion_rate;
END;
$$ LANGUAGE plpgsql;

-- 2. Daily new user signups for the last 30 days
CREATE OR REPLACE FUNCTION get_daily_signups()
RETURNS TABLE (
  signup_date DATE,
  signup_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    date_trunc('day', created_at)::DATE AS signup_date,
    COUNT(*) AS signup_count
  FROM auth.users
  WHERE created_at >= now() - interval '30 days'
  GROUP BY signup_date
  ORDER BY signup_date ASC;
END;
$$ LANGUAGE plpgsql;

-- 3. Monthly revenue for the last 12 months
CREATE OR REPLACE FUNCTION get_monthly_revenue()
RETURNS TABLE (
  month DATE,
  revenue BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    date_trunc('month', billing_date)::DATE AS month,
    SUM(amount_cents) / 100 AS revenue
  FROM public.billing_history
  WHERE
    status = 'paid' AND billing_date >= now() - interval '12 months'
  GROUP BY month
  ORDER BY month ASC;
END;
$$ LANGUAGE plpgsql;
