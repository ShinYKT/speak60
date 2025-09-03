-- Refund System Migration
-- Adds refund tracking capabilities to the subscription system

-- Add refund columns to subscriptions table
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS refund_requested_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS refund_completed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS refund_amount INTEGER; -- Amount in cents
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS refund_reason VARCHAR(100);
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS refund_stripe_id VARCHAR(100); -- Stripe refund ID

-- Create refund_requests table for tracking refund workflow
CREATE TABLE refund_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  
  -- Request details
  reason VARCHAR(100) NOT NULL,
  reason_details TEXT,
  amount_cents INTEGER NOT NULL,
  
  -- Processing status
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'processed', 'failed', 'cancelled'
  
  -- Stripe integration
  stripe_refund_id VARCHAR(100), -- Stripe refund ID after processing
  stripe_charge_id VARCHAR(100), -- Original charge ID
  
  -- Processing details
  processed_at TIMESTAMP WITH TIME ZONE,
  processed_by VARCHAR(50), -- 'system', 'admin', etc.
  failure_reason TEXT,
  
  -- Timestamps
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_refund_status CHECK (status IN ('pending', 'approved', 'processed', 'failed', 'cancelled')),
  CONSTRAINT positive_amount CHECK (amount_cents > 0)
);

-- Add indexes for performance
CREATE INDEX idx_refund_requests_subscription_id ON refund_requests(subscription_id);
CREATE INDEX idx_refund_requests_user_id ON refund_requests(user_id);
CREATE INDEX idx_refund_requests_status ON refund_requests(status);
CREATE INDEX idx_refund_requests_requested_at ON refund_requests(requested_at);

-- Row Level Security
ALTER TABLE refund_requests ENABLE ROW LEVEL SECURITY;

-- Users can only see their own refund requests
CREATE POLICY "Users can view own refund requests" ON refund_requests FOR SELECT USING (
  auth.uid()::varchar = user_id
);

-- Users can create refund requests for their own subscriptions
CREATE POLICY "Users can create own refund requests" ON refund_requests FOR INSERT WITH CHECK (
  auth.uid()::varchar = user_id
);

-- Service role can access everything
CREATE POLICY "Service role full access refund_requests" ON refund_requests FOR ALL USING (
  auth.jwt() ->> 'role' = 'service_role'
);

-- Function to check if refund is eligible (within 7 days)
CREATE OR REPLACE FUNCTION is_refund_eligible(
  p_subscription_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
  subscription_created_at TIMESTAMP WITH TIME ZONE;
  existing_refund_count INTEGER;
BEGIN
  -- Get subscription creation date
  SELECT created_at INTO subscription_created_at
  FROM subscriptions
  WHERE id = p_subscription_id;
  
  -- Check if subscription exists
  IF subscription_created_at IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Check if within 7 days
  IF subscription_created_at < NOW() - INTERVAL '7 days' THEN
    RETURN FALSE;
  END IF;
  
  -- Check if there's already a processed or pending refund
  SELECT COUNT(*) INTO existing_refund_count
  FROM refund_requests
  WHERE subscription_id = p_subscription_id
  AND status IN ('pending', 'approved', 'processed');
  
  -- Not eligible if there's already a refund request
  IF existing_refund_count > 0 THEN
    RETURN FALSE;
  END IF;
  
  -- Check if subscription is already refunded
  SELECT COUNT(*) INTO existing_refund_count
  FROM subscriptions
  WHERE id = p_subscription_id
  AND refund_completed_at IS NOT NULL;
  
  IF existing_refund_count > 0 THEN
    RETURN FALSE;
  END IF;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Function to create a refund request
CREATE OR REPLACE FUNCTION create_refund_request(
  p_user_id VARCHAR(50),
  p_subscription_id UUID,
  p_reason VARCHAR(100),
  p_reason_details TEXT DEFAULT NULL
)
RETURNS TABLE (
  request_id UUID,
  eligible BOOLEAN,
  message TEXT
) AS $$
DECLARE
  v_subscription_record subscriptions%ROWTYPE;
  v_request_id UUID;
  v_eligible BOOLEAN;
BEGIN
  -- Check eligibility
  v_eligible := is_refund_eligible(p_subscription_id);
  
  IF NOT v_eligible THEN
    RETURN QUERY SELECT NULL::UUID, FALSE, 'Refund request not eligible (outside 7-day window or already refunded)';
    RETURN;
  END IF;
  
  -- Get subscription details
  SELECT * INTO v_subscription_record
  FROM subscriptions
  WHERE id = p_subscription_id AND user_id = p_user_id;
  
  IF v_subscription_record.id IS NULL THEN
    RETURN QUERY SELECT NULL::UUID, FALSE, 'Subscription not found';
    RETURN;
  END IF;
  
  -- Calculate refund amount (assume full refund for now)
  -- In production, this might be prorated based on usage
  
  -- Create refund request
  INSERT INTO refund_requests (
    subscription_id,
    user_id,
    reason,
    reason_details,
    amount_cents,
    stripe_charge_id,
    status
  ) VALUES (
    p_subscription_id,
    p_user_id,
    p_reason,
    p_reason_details,
    COALESCE((
      -- Try to get amount from latest successful payment
      SELECT amount FROM subscription_events 
      WHERE subscription_id = p_subscription_id 
      AND type = 'invoice.payment_succeeded'
      ORDER BY created_at DESC 
      LIMIT 1
    ), 100), -- Default to ¥100 (10000 cents)
    v_subscription_record.stripe_subscription_id, -- Use subscription ID for now
    'pending'
  ) RETURNING id INTO v_request_id;
  
  -- Update subscription status to mark refund requested
  UPDATE subscriptions
  SET 
    refund_requested_at = NOW(),
    updated_at = NOW()
  WHERE id = p_subscription_id;
  
  RETURN QUERY SELECT v_request_id, TRUE, 'Refund request created successfully';
END;
$$ LANGUAGE plpgsql;

-- Function to get user's refund requests
CREATE OR REPLACE FUNCTION get_user_refund_requests(
  p_user_id VARCHAR(50),
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  subscription_id UUID,
  reason VARCHAR(100),
  reason_details TEXT,
  amount_cents INTEGER,
  status VARCHAR(20),
  requested_at TIMESTAMP WITH TIME ZONE,
  processed_at TIMESTAMP WITH TIME ZONE,
  days_since_subscription INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rr.id,
    rr.subscription_id,
    rr.reason,
    rr.reason_details,
    rr.amount_cents,
    rr.status,
    rr.requested_at,
    rr.processed_at,
    EXTRACT(DAYS FROM (rr.requested_at - s.created_at))::INTEGER as days_since_subscription
  FROM refund_requests rr
  JOIN subscriptions s ON rr.subscription_id = s.id
  WHERE rr.user_id = p_user_id
  ORDER BY rr.requested_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Function to process refund (for admin/system use)
CREATE OR REPLACE FUNCTION process_refund_request(
  p_request_id UUID,
  p_stripe_refund_id VARCHAR(100),
  p_processed_by VARCHAR(50) DEFAULT 'system'
)
RETURNS BOOLEAN AS $$
DECLARE
  v_request refund_requests%ROWTYPE;
BEGIN
  -- Get refund request
  SELECT * INTO v_request
  FROM refund_requests
  WHERE id = p_request_id;
  
  IF v_request.id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Update refund request as processed
  UPDATE refund_requests
  SET 
    status = 'processed',
    stripe_refund_id = p_stripe_refund_id,
    processed_at = NOW(),
    processed_by = p_processed_by,
    updated_at = NOW()
  WHERE id = p_request_id;
  
  -- Update subscription with refund details
  UPDATE subscriptions
  SET 
    refund_completed_at = NOW(),
    refund_amount = v_request.amount_cents,
    refund_reason = v_request.reason,
    refund_stripe_id = p_stripe_refund_id,
    status = 'refunded',
    updated_at = NOW()
  WHERE id = v_request.subscription_id;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_refund_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_refund_requests_updated_at
  BEFORE UPDATE ON refund_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_refund_requests_updated_at();

-- Sample refund reasons (could be used for dropdown)
CREATE TABLE IF NOT EXISTS refund_reasons (
  id SERIAL PRIMARY KEY,
  reason_code VARCHAR(50) NOT NULL UNIQUE,
  display_text VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INTEGER DEFAULT 0
);

INSERT INTO refund_reasons (reason_code, display_text, sort_order) VALUES
  ('not_satisfied', 'サービスに満足できませんでした', 1),
  ('technical_issues', '技術的な問題がありました', 2),
  ('accidental_purchase', '間違って購入してしまいました', 3),
  ('changed_mind', '考えが変わりました', 4),
  ('financial_reasons', '経済的な理由', 5),
  ('found_alternative', '他のサービスを見つけました', 6),
  ('other', 'その他', 99)
ON CONFLICT (reason_code) DO NOTHING;

-- Indexes for refund_reasons
CREATE INDEX IF NOT EXISTS idx_refund_reasons_active ON refund_reasons(is_active);
CREATE INDEX IF NOT EXISTS idx_refund_reasons_sort_order ON refund_reasons(sort_order);

COMMENT ON TABLE refund_requests IS 'Tracks refund requests and their processing status';
COMMENT ON TABLE refund_reasons IS 'Predefined refund reasons for user selection';
COMMENT ON FUNCTION is_refund_eligible IS 'Checks if a subscription is eligible for refund (within 7 days, no existing refunds)';
COMMENT ON FUNCTION create_refund_request IS 'Creates a new refund request for a subscription';
COMMENT ON FUNCTION process_refund_request IS 'Processes a refund request and updates subscription status';