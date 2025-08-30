-- ============================================================================
-- Speak60 Database Schema - Critical Migration
-- ============================================================================
-- Execute this in Supabase SQL Editor
-- Priority: CRITICAL - Current in-memory implementation will cause data loss

-- ============================================================================
-- 1. DROP EXISTING TABLES (if they exist)
-- ============================================================================
DROP TABLE IF EXISTS scoring_attempts CASCADE;
DROP TABLE IF EXISTS anonymous_attempts CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS audio_files CASCADE;
DROP TABLE IF EXISTS user_progress CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================================
-- 2. MAIN TABLES
-- ============================================================================

-- Users table (Magic Link Authentication)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  anonymous_id VARCHAR(255), -- Link to existing anonymous usage
  last_login_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_anonymous_id ON users(anonymous_id) WHERE anonymous_id IS NOT NULL;

-- User Progress (Day Progression System)
CREATE TABLE user_progress (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  
  -- Day progression fields
  current_day INTEGER DEFAULT 1 CHECK (current_day >= 1 AND current_day <= 365),
  start_date DATE DEFAULT CURRENT_DATE,
  completed_days INTEGER[] DEFAULT '{}', -- PostgreSQL array of completed day numbers
  streak_count INTEGER DEFAULT 0,
  total_phrases_completed INTEGER DEFAULT 0,
  
  -- Legacy compatibility fields
  current_streak INTEGER DEFAULT 0,
  total_days INTEGER DEFAULT 0,
  stamps INTEGER[] DEFAULT '{}',
  last_attempt_date VARCHAR(255) DEFAULT '',
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audio Files (24-hour deletion tracking)
CREATE TABLE audio_files (
  id VARCHAR(255) PRIMARY KEY, -- Compatible with existing generateFileId()
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  anonymous_id VARCHAR(255), -- For anonymous users
  phrase_id VARCHAR(255) NOT NULL,
  
  -- File information
  original_name VARCHAR(255) NOT NULL,
  stored_path VARCHAR(500) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INTEGER NOT NULL,
  
  -- Expiration tracking
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  deleted_at TIMESTAMP WITH TIME ZONE, -- Track actual deletion
  
  -- Scoring information
  scoring_completed BOOLEAN DEFAULT FALSE,
  scoring_result JSONB
);

-- Create indexes for audio files
CREATE INDEX idx_audio_files_expires_at ON audio_files(expires_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_audio_files_user_id ON audio_files(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_audio_files_anonymous_id ON audio_files(anonymous_id) WHERE anonymous_id IS NOT NULL;

-- Subscription Data (Stripe Integration)
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  
  -- Stripe information
  stripe_customer_id VARCHAR(255) NOT NULL,
  stripe_subscription_id VARCHAR(255) UNIQUE NOT NULL,
  stripe_price_id VARCHAR(255),
  
  -- Subscription details
  status VARCHAR(50) NOT NULL, -- active, past_due, canceled, etc.
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,
  
  -- Anonymous user migration
  anonymous_id VARCHAR(255), -- Original anonymous user ID
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for subscriptions
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe_customer_id ON subscriptions(stripe_customer_id);
CREATE INDEX idx_subscriptions_stripe_subscription_id ON subscriptions(stripe_subscription_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);

-- Anonymous Usage Tracking (Rate Limiting)
CREATE TABLE anonymous_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anonymous_id VARCHAR(255) NOT NULL,
  fingerprint VARCHAR(255),
  ip_address INET,
  
  -- Attempt tracking
  attempt_date DATE DEFAULT CURRENT_DATE,
  attempt_count INTEGER DEFAULT 1,
  
  -- Audio file reference
  audio_file_id VARCHAR(255) REFERENCES audio_files(id),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Unique constraint for rate limiting
  UNIQUE(anonymous_id, attempt_date)
);

-- Create indexes for anonymous attempts
CREATE INDEX idx_anonymous_attempts_anonymous_id ON anonymous_attempts(anonymous_id);
CREATE INDEX idx_anonymous_attempts_date ON anonymous_attempts(attempt_date);

-- Scoring Attempts (History)
CREATE TABLE scoring_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  anonymous_id VARCHAR(255),
  
  phrase_id VARCHAR(255) NOT NULL,
  audio_file_id VARCHAR(255) REFERENCES audio_files(id),
  
  -- Scoring results
  score_total INTEGER,
  score_words INTEGER,
  score_pronunciation INTEGER,
  score_intonation INTEGER,
  score_pace INTEGER,
  
  -- STT results
  transcript TEXT,
  confidence DECIMAL(3,2),
  
  -- Metadata
  recording_duration DECIMAL(5,2), -- seconds
  processing_time INTEGER, -- milliseconds
  stt_service VARCHAR(50) DEFAULT 'mock',
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for scoring attempts
CREATE INDEX idx_scoring_attempts_user_id ON scoring_attempts(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_scoring_attempts_anonymous_id ON scoring_attempts(anonymous_id) WHERE anonymous_id IS NOT NULL;
CREATE INDEX idx_scoring_attempts_created_at ON scoring_attempts(created_at);
CREATE INDEX idx_scoring_attempts_phrase_id ON scoring_attempts(phrase_id);

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE audio_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE anonymous_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE scoring_attempts ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own data" ON users FOR SELECT 
  USING (auth.uid() = id);
  
CREATE POLICY "Users can update own data" ON users FOR UPDATE 
  USING (auth.uid() = id);

-- User progress policies
CREATE POLICY "Users can view own progress" ON user_progress FOR ALL 
  USING (auth.uid() = user_id);

-- Audio files policies (users can access their own files or anonymous files they created)
CREATE POLICY "Users can access own audio files" ON audio_files FOR ALL 
  USING (
    auth.uid() = user_id OR 
    (auth.uid() IS NULL AND anonymous_id IS NOT NULL)
  );

-- Subscriptions policies
CREATE POLICY "Users can view own subscriptions" ON subscriptions FOR ALL 
  USING (auth.uid() = user_id);

-- Anonymous attempts - allow access by anonymous_id
CREATE POLICY "Anonymous attempts access" ON anonymous_attempts FOR ALL 
  USING (true); -- Will be controlled by application logic

-- Scoring attempts policies
CREATE POLICY "Users can view own scoring attempts" ON scoring_attempts FOR ALL 
  USING (
    auth.uid() = user_id OR
    (auth.uid() IS NULL AND anonymous_id IS NOT NULL)
  );

-- Service role can access everything
CREATE POLICY "Service role full access users" ON users FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');
  
CREATE POLICY "Service role full access user_progress" ON user_progress FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');
  
CREATE POLICY "Service role full access audio_files" ON audio_files FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');
  
CREATE POLICY "Service role full access subscriptions" ON subscriptions FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');
  
CREATE POLICY "Service role full access anonymous_attempts" ON anonymous_attempts FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');
  
CREATE POLICY "Service role full access scoring_attempts" ON scoring_attempts FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- 4. TRIGGERS AND FUNCTIONS
-- ============================================================================

-- Auto-update timestamps function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER users_updated_at 
  BEFORE UPDATE ON users 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER user_progress_updated_at 
  BEFORE UPDATE ON user_progress 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER subscriptions_updated_at 
  BEFORE UPDATE ON subscriptions 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Audio file cleanup function
CREATE OR REPLACE FUNCTION cleanup_expired_audio_files()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Mark files as deleted (don't actually delete for audit trail)
  UPDATE audio_files 
  SET deleted_at = NOW()
  WHERE expires_at < NOW() 
    AND deleted_at IS NULL;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  -- Log the cleanup operation
  INSERT INTO scoring_attempts (
    anonymous_id, 
    phrase_id, 
    transcript, 
    stt_service
  ) VALUES (
    'system_cleanup', 
    'audio_cleanup', 
    'Cleaned up ' || deleted_count || ' expired audio files', 
    'cleanup_function'
  );
  
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Rate limiting function for anonymous users
CREATE OR REPLACE FUNCTION check_anonymous_rate_limit(
  p_anonymous_id VARCHAR(255),
  p_fingerprint VARCHAR(255) DEFAULT NULL,
  p_ip_address INET DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  current_attempt_count INTEGER := 0;
BEGIN
  -- Get today's attempt count
  SELECT COALESCE(attempt_count, 0) INTO current_attempt_count
  FROM anonymous_attempts
  WHERE anonymous_id = p_anonymous_id 
    AND attempt_date = CURRENT_DATE;
  
  -- Check if under limit (1 free attempt per day)
  IF current_attempt_count < 1 THEN
    -- Insert or update attempt record
    INSERT INTO anonymous_attempts (
      anonymous_id, 
      fingerprint, 
      ip_address,
      attempt_count
    )
    VALUES (p_anonymous_id, p_fingerprint, p_ip_address, 1)
    ON CONFLICT (anonymous_id, attempt_date) 
    DO UPDATE SET 
      attempt_count = anonymous_attempts.attempt_count + 1,
      fingerprint = COALESCE(EXCLUDED.fingerprint, anonymous_attempts.fingerprint),
      ip_address = COALESCE(EXCLUDED.ip_address, anonymous_attempts.ip_address);
    
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql;

-- Function to get user progress with defaults
CREATE OR REPLACE FUNCTION get_or_create_user_progress(p_user_id UUID)
RETURNS TABLE (
  user_id UUID,
  current_day INTEGER,
  start_date DATE,
  completed_days INTEGER[],
  streak_count INTEGER,
  total_phrases_completed INTEGER
) AS $$
BEGIN
  -- Try to get existing progress
  RETURN QUERY
  SELECT 
    up.user_id,
    up.current_day,
    up.start_date,
    up.completed_days,
    up.streak_count,
    up.total_phrases_completed
  FROM user_progress up
  WHERE up.user_id = p_user_id;
  
  -- If no progress exists, create it
  IF NOT FOUND THEN
    INSERT INTO user_progress (user_id) VALUES (p_user_id);
    
    RETURN QUERY
    SELECT 
      up.user_id,
      up.current_day,
      up.start_date,
      up.completed_days,
      up.streak_count,
      up.total_phrases_completed
    FROM user_progress up
    WHERE up.user_id = p_user_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 5. INITIAL DATA AND TESTING
-- ============================================================================

-- Insert a test user for verification
INSERT INTO users (email, anonymous_id) VALUES 
  ('test@speak60.app', 'test_migration_user')
ON CONFLICT (email) DO NOTHING;

-- ============================================================================
-- 6. VERIFICATION QUERIES
-- ============================================================================

-- Verify schema creation
SELECT 
  schemaname,
  tablename,
  hasindexes,
  hasrules,
  hastriggers
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename IN ('users', 'user_progress', 'audio_files', 'subscriptions', 'anonymous_attempts', 'scoring_attempts')
ORDER BY tablename;

-- Verify RLS is enabled
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename IN ('users', 'user_progress', 'audio_files', 'subscriptions', 'anonymous_attempts', 'scoring_attempts')
ORDER BY tablename;

-- Test basic functions
SELECT cleanup_expired_audio_files() as cleaned_files;
SELECT check_anonymous_rate_limit('test_user_123', 'test_fingerprint', '127.0.0.1'::inet) as rate_limit_check;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
-- Execute this entire file in Supabase SQL Editor
-- Then proceed to Phase 2: Database Service Implementation