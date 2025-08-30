-- Create subscriptions table for Speak60
-- This table stores user subscription information synced with Stripe

CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Stripe identifiers
  stripe_subscription_id VARCHAR(100) UNIQUE NOT NULL,
  stripe_customer_id VARCHAR(100) NOT NULL,
  stripe_price_id VARCHAR(100) NOT NULL,
  
  -- Subscription details
  status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'canceled', 'past_due', 'trialing', 'incomplete'
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,
  
  -- Anonymous user linking
  anonymous_id VARCHAR(100), -- For linking before user registration
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_subscription_status CHECK (
    status IN ('active', 'canceled', 'past_due', 'trialing', 'incomplete', 'incomplete_expired', 'unpaid')
  )
);

-- Indexes for performance
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe_subscription_id ON subscriptions(stripe_subscription_id);
CREATE INDEX idx_subscriptions_stripe_customer_id ON subscriptions(stripe_customer_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_anonymous_id ON subscriptions(anonymous_id) WHERE anonymous_id IS NOT NULL;

-- Row Level Security
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Users can only see their own subscriptions
CREATE POLICY "Users can view own subscriptions" ON subscriptions FOR SELECT USING (
  auth.uid()::varchar = user_id
);

-- Service role can access everything (for Stripe webhooks)
CREATE POLICY "Service role full access subscriptions" ON subscriptions FOR ALL USING (
  auth.jwt() ->> 'role' = 'service_role'
);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_subscriptions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_subscriptions_updated_at();

-- Comments for documentation
COMMENT ON TABLE subscriptions IS 'Stores user subscription information synced with Stripe webhooks';
COMMENT ON COLUMN subscriptions.stripe_subscription_id IS 'Unique Stripe subscription identifier';
COMMENT ON COLUMN subscriptions.anonymous_id IS 'Links subscription to anonymous users before registration';