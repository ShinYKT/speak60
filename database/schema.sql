-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE,
  subscription_status TEXT DEFAULT 'free' CHECK (subscription_status IN ('free', 'active', 'cancelled', 'past_due')),
  subscription_start DATE,
  stripe_customer_id TEXT UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Attempts table (for authenticated users)
CREATE TABLE attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  phrase_id TEXT NOT NULL,
  recording_url TEXT,
  recording_duration INTEGER, -- in seconds
  score JSONB,
  attempt_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Anonymous attempts table (for tracking free attempts)
CREATE TABLE anonymous_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  anonymous_id TEXT NOT NULL,
  fingerprint TEXT,
  ip_address TEXT,
  attempt_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Subscriptions table
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('active', 'cancelled', 'past_due', 'unpaid')),
  current_period_start DATE,
  current_period_end DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_stripe_customer_id ON users(stripe_customer_id);
CREATE INDEX idx_attempts_user_id ON attempts(user_id);
CREATE INDEX idx_attempts_attempt_date ON attempts(attempt_date);
CREATE INDEX idx_attempts_phrase_id ON attempts(phrase_id);
CREATE INDEX idx_anonymous_attempts_anonymous_id ON anonymous_attempts(anonymous_id);
CREATE INDEX idx_anonymous_attempts_fingerprint ON anonymous_attempts(fingerprint);
CREATE INDEX idx_anonymous_attempts_ip_address ON anonymous_attempts(ip_address);
CREATE INDEX idx_anonymous_attempts_attempt_date ON anonymous_attempts(attempt_date);
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe_subscription_id ON subscriptions(stripe_subscription_id);

-- Row Level Security (RLS) Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE anonymous_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can view their own data" ON users
  FOR ALL USING (auth.uid() = id);

-- Users can only see their own attempts
CREATE POLICY "Users can view their own attempts" ON attempts
  FOR ALL USING (auth.uid() = user_id);

-- Limit daily attempts for authenticated users (1 regular + 1 retry = max 2)
CREATE POLICY "Limit daily attempts" ON attempts
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    (SELECT COUNT(*) FROM attempts 
     WHERE user_id = auth.uid() 
     AND attempt_date = CURRENT_DATE) < 2
  );

-- Anonymous attempts - allow insert but restrict by IP/fingerprint
CREATE POLICY "Allow anonymous attempts insert" ON anonymous_attempts
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Anonymous users can view their attempts" ON anonymous_attempts
  FOR SELECT USING (true);

-- Users can only see their own subscriptions
CREATE POLICY "Users can view their own subscriptions" ON subscriptions
  FOR ALL USING (auth.uid() = user_id);

-- Functions for checking attempt limits

-- Function to check if anonymous user has exceeded free attempts
CREATE OR REPLACE FUNCTION check_anonymous_attempt_limit(
  anon_id TEXT,
  fp TEXT DEFAULT NULL,
  ip TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  attempt_count INTEGER;
BEGIN
  -- Count attempts by anonymous_id, fingerprint, or IP
  SELECT COUNT(*) INTO attempt_count
  FROM anonymous_attempts
  WHERE (
    anonymous_id = anon_id OR
    (fp IS NOT NULL AND fingerprint = fp) OR
    (ip IS NOT NULL AND ip_address = ip)
  );
  
  -- Allow if no previous attempts found
  RETURN attempt_count = 0;
END;
$$ LANGUAGE plpgsql;

-- Function to check daily attempt limit for authenticated users
CREATE OR REPLACE FUNCTION check_daily_attempt_limit(user_uuid UUID) RETURNS INTEGER AS $$
DECLARE
  today_attempts INTEGER;
BEGIN
  SELECT COUNT(*) INTO today_attempts
  FROM attempts
  WHERE user_id = user_uuid AND attempt_date = CURRENT_DATE;
  
  RETURN 2 - today_attempts; -- Returns remaining attempts (max 2 per day)
END;
$$ LANGUAGE plpgsql;

-- Function to get user subscription status
CREATE OR REPLACE FUNCTION get_user_subscription_status(user_uuid UUID) RETURNS TEXT AS $$
DECLARE
  sub_status TEXT;
BEGIN
  SELECT subscription_status INTO sub_status
  FROM users
  WHERE id = user_uuid;
  
  RETURN COALESCE(sub_status, 'free');
END;
$$ LANGUAGE plpgsql;