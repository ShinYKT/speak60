-- Subscription Management Migration
-- Adds billing history and enhanced subscription management capabilities

-- Create billing_history table for tracking all billing events
CREATE TABLE billing_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE CASCADE,
  
  -- Stripe identifiers
  stripe_invoice_id VARCHAR(100) UNIQUE,
  stripe_payment_intent_id VARCHAR(100),
  stripe_charge_id VARCHAR(100),
  
  -- Billing details
  amount_cents INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'JPY',
  description TEXT,
  
  -- Status and timing
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'paid', 'failed', 'refunded', 'void'
  billing_date DATE NOT NULL,
  period_start DATE,
  period_end DATE,
  
  -- Payment method info
  payment_method_type VARCHAR(50), -- 'card', 'bank_account', etc.
  payment_method_brand VARCHAR(50), -- 'visa', 'mastercard', etc.
  payment_method_last4 VARCHAR(4),
  
  -- Invoice details
  invoice_pdf_url TEXT,
  invoice_number VARCHAR(100),
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_billing_status CHECK (status IN ('pending', 'paid', 'failed', 'refunded', 'void')),
  CONSTRAINT positive_amount CHECK (amount_cents > 0)
);

-- Add indexes for performance
CREATE INDEX idx_billing_history_user_id ON billing_history(user_id);
CREATE INDEX idx_billing_history_subscription_id ON billing_history(subscription_id);
CREATE INDEX idx_billing_history_status ON billing_history(status);
CREATE INDEX idx_billing_history_billing_date ON billing_history(billing_date DESC);
CREATE INDEX idx_billing_history_stripe_invoice_id ON billing_history(stripe_invoice_id);

-- Add cancellation fields to subscriptions table
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN DEFAULT FALSE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS canceled_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS cancellation_reason VARCHAR(100);
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS immediate_cancellation BOOLEAN DEFAULT FALSE;

-- Row Level Security for billing_history
ALTER TABLE billing_history ENABLE ROW LEVEL SECURITY;

-- Users can only see their own billing history
CREATE POLICY "Users can view own billing history" ON billing_history FOR SELECT USING (
  auth.uid()::varchar = user_id
);

-- Service role can access everything
CREATE POLICY "Service role full access billing_history" ON billing_history FOR ALL USING (
  auth.jwt() ->> 'role' = 'service_role'
);

-- Function to create billing record from Stripe webhook
CREATE OR REPLACE FUNCTION create_billing_record(
  p_user_id VARCHAR(50),
  p_subscription_id UUID,
  p_stripe_invoice_id VARCHAR(100),
  p_amount_cents INTEGER,
  p_status VARCHAR(20),
  p_billing_date DATE,
  p_period_start DATE DEFAULT NULL,
  p_period_end DATE DEFAULT NULL,
  p_description TEXT DEFAULT NULL,
  p_payment_method_type VARCHAR(50) DEFAULT NULL,
  p_payment_method_brand VARCHAR(50) DEFAULT NULL,
  p_payment_method_last4 VARCHAR(4) DEFAULT NULL,
  p_invoice_pdf_url TEXT DEFAULT NULL,
  p_invoice_number VARCHAR(100) DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  billing_id UUID;
BEGIN
  INSERT INTO billing_history (
    user_id,
    subscription_id,
    stripe_invoice_id,
    amount_cents,
    status,
    billing_date,
    period_start,
    period_end,
    description,
    payment_method_type,
    payment_method_brand,
    payment_method_last4,
    invoice_pdf_url,
    invoice_number
  ) VALUES (
    p_user_id,
    p_subscription_id,
    p_stripe_invoice_id,
    p_amount_cents,
    p_status,
    p_billing_date,
    p_period_start,
    p_period_end,
    p_description,
    p_payment_method_type,
    p_payment_method_brand,
    p_payment_method_last4,
    p_invoice_pdf_url,
    p_invoice_number
  ) 
  ON CONFLICT (stripe_invoice_id) 
  DO UPDATE SET
    status = EXCLUDED.status,
    amount_cents = EXCLUDED.amount_cents,
    payment_method_type = EXCLUDED.payment_method_type,
    payment_method_brand = EXCLUDED.payment_method_brand,
    payment_method_last4 = EXCLUDED.payment_method_last4,
    invoice_pdf_url = EXCLUDED.invoice_pdf_url,
    updated_at = NOW()
  RETURNING id INTO billing_id;
  
  RETURN billing_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get user billing history
CREATE OR REPLACE FUNCTION get_user_billing_history(
  p_user_id VARCHAR(50),
  p_limit INTEGER DEFAULT 12
)
RETURNS TABLE (
  id UUID,
  stripe_invoice_id VARCHAR(100),
  amount_cents INTEGER,
  status VARCHAR(20),
  billing_date DATE,
  period_start DATE,
  period_end DATE,
  description TEXT,
  payment_method_type VARCHAR(50),
  payment_method_brand VARCHAR(50),
  payment_method_last4 VARCHAR(4),
  invoice_pdf_url TEXT,
  invoice_number VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    bh.id,
    bh.stripe_invoice_id,
    bh.amount_cents,
    bh.status,
    bh.billing_date,
    bh.period_start,
    bh.period_end,
    bh.description,
    bh.payment_method_type,
    bh.payment_method_brand,
    bh.payment_method_last4,
    bh.invoice_pdf_url,
    bh.invoice_number,
    bh.created_at
  FROM billing_history bh
  WHERE bh.user_id = p_user_id
  ORDER BY bh.billing_date DESC, bh.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Function to cancel subscription
CREATE OR REPLACE FUNCTION cancel_subscription(
  p_user_id VARCHAR(50),
  p_subscription_id UUID,
  p_cancel_immediately BOOLEAN DEFAULT FALSE,
  p_cancellation_reason VARCHAR(100) DEFAULT 'user_requested'
)
RETURNS TABLE (
  success BOOLEAN,
  message TEXT,
  canceled_at TIMESTAMP WITH TIME ZONE,
  cancel_at_period_end BOOLEAN
) AS $$
DECLARE
  v_subscription subscriptions%ROWTYPE;
  v_canceled_at TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Get subscription
  SELECT * INTO v_subscription
  FROM subscriptions
  WHERE id = p_subscription_id AND user_id = p_user_id;
  
  IF v_subscription.id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Subscription not found', NULL::TIMESTAMP WITH TIME ZONE, FALSE;
    RETURN;
  END IF;
  
  IF v_subscription.status = 'canceled' THEN
    RETURN QUERY SELECT FALSE, 'Subscription already canceled', v_subscription.canceled_at, v_subscription.cancel_at_period_end;
    RETURN;
  END IF;
  
  -- Determine cancellation timing
  IF p_cancel_immediately THEN
    v_canceled_at := NOW();
  ELSE
    v_canceled_at := NULL; -- Will be canceled at period end
  END IF;
  
  -- Update subscription
  UPDATE subscriptions
  SET 
    cancel_at_period_end = NOT p_cancel_immediately,
    canceled_at = v_canceled_at,
    cancellation_reason = p_cancellation_reason,
    immediate_cancellation = p_cancel_immediately,
    status = CASE 
      WHEN p_cancel_immediately THEN 'canceled'
      ELSE status -- Keep current status until period end
    END,
    updated_at = NOW()
  WHERE id = p_subscription_id;
  
  RETURN QUERY SELECT 
    TRUE, 
    CASE 
      WHEN p_cancel_immediately THEN 'Subscription canceled immediately'
      ELSE 'Subscription will be canceled at the end of current period'
    END,
    v_canceled_at,
    NOT p_cancel_immediately;
END;
$$ LANGUAGE plpgsql;

-- Function to get subscription details with billing info
CREATE OR REPLACE FUNCTION get_subscription_details(
  p_user_id VARCHAR(50)
)
RETURNS TABLE (
  subscription_id UUID,
  status VARCHAR(50),
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,
  cancel_at_period_end BOOLEAN,
  canceled_at TIMESTAMP WITH TIME ZONE,
  cancellation_reason VARCHAR(100),
  stripe_subscription_id VARCHAR(100),
  stripe_customer_id VARCHAR(100),
  days_remaining INTEGER,
  next_billing_date DATE,
  total_paid_amount INTEGER,
  successful_payments INTEGER,
  failed_payments INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id as subscription_id,
    s.status,
    s.current_period_start,
    s.current_period_end,
    COALESCE(s.cancel_at_period_end, FALSE) as cancel_at_period_end,
    s.canceled_at,
    s.cancellation_reason,
    s.stripe_subscription_id,
    s.stripe_customer_id,
    CASE 
      WHEN s.current_period_end IS NOT NULL THEN
        GREATEST(0, EXTRACT(DAYS FROM (s.current_period_end - NOW()))::INTEGER)
      ELSE NULL
    END as days_remaining,
    CASE 
      WHEN s.status = 'active' AND NOT COALESCE(s.cancel_at_period_end, FALSE) THEN
        DATE(s.current_period_end + INTERVAL '1 month')
      ELSE NULL
    END as next_billing_date,
    COALESCE(billing_stats.total_paid, 0) as total_paid_amount,
    COALESCE(billing_stats.successful_count, 0) as successful_payments,
    COALESCE(billing_stats.failed_count, 0) as failed_payments
  FROM subscriptions s
  LEFT JOIN (
    SELECT 
      subscription_id,
      SUM(CASE WHEN status = 'paid' THEN amount_cents ELSE 0 END) as total_paid,
      COUNT(CASE WHEN status = 'paid' THEN 1 END) as successful_count,
      COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_count
    FROM billing_history
    WHERE user_id = p_user_id
    GROUP BY subscription_id
  ) billing_stats ON s.id = billing_stats.subscription_id
  WHERE s.user_id = p_user_id
  ORDER BY s.created_at DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Function to reactivate canceled subscription (if not past period end)
CREATE OR REPLACE FUNCTION reactivate_subscription(
  p_user_id VARCHAR(50),
  p_subscription_id UUID
)
RETURNS TABLE (
  success BOOLEAN,
  message TEXT
) AS $$
DECLARE
  v_subscription subscriptions%ROWTYPE;
BEGIN
  -- Get subscription
  SELECT * INTO v_subscription
  FROM subscriptions
  WHERE id = p_subscription_id AND user_id = p_user_id;
  
  IF v_subscription.id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Subscription not found';
    RETURN;
  END IF;
  
  IF v_subscription.status != 'active' AND NOT COALESCE(v_subscription.cancel_at_period_end, FALSE) THEN
    RETURN QUERY SELECT FALSE, 'Subscription cannot be reactivated';
    RETURN;
  END IF;
  
  IF v_subscription.current_period_end < NOW() THEN
    RETURN QUERY SELECT FALSE, 'Subscription period has ended';
    RETURN;
  END IF;
  
  -- Reactivate subscription
  UPDATE subscriptions
  SET 
    cancel_at_period_end = FALSE,
    canceled_at = NULL,
    cancellation_reason = NULL,
    immediate_cancellation = FALSE,
    updated_at = NOW()
  WHERE id = p_subscription_id;
  
  RETURN QUERY SELECT TRUE, 'Subscription reactivated successfully';
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at timestamp on billing_history
CREATE OR REPLACE FUNCTION update_billing_history_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_billing_history_updated_at
  BEFORE UPDATE ON billing_history
  FOR EACH ROW
  EXECUTE FUNCTION update_billing_history_updated_at();

-- Create indexes for better query performance
CREATE INDEX idx_subscriptions_cancel_at_period_end ON subscriptions(cancel_at_period_end) WHERE cancel_at_period_end = TRUE;
CREATE INDEX idx_subscriptions_canceled_at ON subscriptions(canceled_at) WHERE canceled_at IS NOT NULL;

COMMENT ON TABLE billing_history IS 'Tracks all billing events and invoice history for subscriptions';
COMMENT ON FUNCTION create_billing_record IS 'Creates or updates billing record from Stripe webhook data';
COMMENT ON FUNCTION get_user_billing_history IS 'Gets paginated billing history for a user';
COMMENT ON FUNCTION cancel_subscription IS 'Cancels subscription with immediate or period-end options';
COMMENT ON FUNCTION get_subscription_details IS 'Gets comprehensive subscription details with billing statistics';
COMMENT ON FUNCTION reactivate_subscription IS 'Reactivates a canceled subscription before period end';