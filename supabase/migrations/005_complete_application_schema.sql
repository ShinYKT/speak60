-- ============================================================================
-- Speak60 Complete Application Schema
-- ============================================================================
-- All tables required for full application functionality

-- ============================================================================
-- USERS TABLE
-- ============================================================================

CREATE TABLE users (
  id VARCHAR(50) PRIMARY KEY DEFAULT 'user_' || EXTRACT(EPOCH FROM NOW())::bigint || '_' || 
    substr(md5(random()::text), 1, 8),
  email VARCHAR(255) UNIQUE NOT NULL,
  anonymous_id VARCHAR(100), -- For linking anonymous users
  
  -- Subscription info
  stripe_customer_id VARCHAR(100),
  subscription_status VARCHAR(50) DEFAULT 'inactive',
  subscription_id VARCHAR(100),
  current_period_end TIMESTAMP WITH TIME ZONE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_login_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_anonymous_id ON users(anonymous_id);
CREATE INDEX idx_users_stripe_customer ON users(stripe_customer_id);

-- ============================================================================
-- USER PROGRESS TABLE
-- ============================================================================

CREATE TABLE user_progress (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  
  -- Day-based progression
  current_day INTEGER DEFAULT 1 CHECK (current_day >= 1 AND current_day <= 365),
  start_date DATE DEFAULT CURRENT_DATE,
  completed_days INTEGER[] DEFAULT '{}', -- Array of completed day numbers
  streak_count INTEGER DEFAULT 0,
  total_phrases_completed INTEGER DEFAULT 0,
  
  -- Legacy streak system (for compatibility)
  current_streak INTEGER DEFAULT 0,
  total_days INTEGER DEFAULT 0,
  stamps INTEGER[] DEFAULT '{}', -- Legacy day stamps
  last_attempt_date DATE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(user_id)
);

-- ============================================================================
-- ATTEMPTS TABLE
-- ============================================================================

CREATE TABLE attempts (
  id VARCHAR(50) PRIMARY KEY DEFAULT 'attempt_' || EXTRACT(EPOCH FROM NOW())::bigint || '_' || 
    substr(md5(random()::text), 1, 8),
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  phrase_id VARCHAR(20), -- Will add foreign key constraint later if phrases table exists
  
  -- Scoring data
  score_total INTEGER CHECK (score_total >= 0 AND score_total <= 100),
  score_words INTEGER CHECK (score_words >= 0 AND score_words <= 40),
  score_pronunciation INTEGER CHECK (score_pronunciation >= 0 AND score_pronunciation <= 30),
  score_intonation INTEGER CHECK (score_intonation >= 0 AND score_intonation <= 20),
  score_pace INTEGER CHECK (score_pace >= 0 AND score_pace <= 10),
  
  -- Performance data
  duration_ms INTEGER,
  audio_file_id VARCHAR(100), -- Reference to stored audio file
  
  -- Detailed results (JSON)
  tokens JSONB, -- ScoredToken[] array
  highlights JSONB, -- Highlight[] array
  raw_stt_result JSONB, -- Raw STT response for debugging
  
  -- Status
  is_successful BOOLEAN DEFAULT FALSE, -- score >= 60
  was_skipped BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_attempts_user_id ON attempts(user_id);
CREATE INDEX idx_attempts_phrase_id ON attempts(phrase_id);
CREATE INDEX idx_attempts_created_at ON attempts(created_at);
CREATE INDEX idx_attempts_score ON attempts(score_total) WHERE score_total IS NOT NULL;

-- ============================================================================
-- DEVICES TABLE
-- ============================================================================

CREATE TABLE devices (
  id VARCHAR(50) PRIMARY KEY DEFAULT 'device_' || EXTRACT(EPOCH FROM NOW())::bigint || '_' || 
    substr(md5(random()::text), 1, 8),
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
  anonymous_id VARCHAR(100), -- For anonymous tracking
  
  -- Device identification
  fingerprint_id VARCHAR(100),
  user_agent TEXT,
  ip_address INET,
  
  -- Usage tracking
  total_attempts INTEGER DEFAULT 0,
  last_attempt_date DATE,
  daily_attempt_count INTEGER DEFAULT 0,
  daily_attempt_reset_date DATE DEFAULT CURRENT_DATE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_devices_user_id ON devices(user_id);
CREATE INDEX idx_devices_anonymous_id ON devices(anonymous_id);
CREATE INDEX idx_devices_fingerprint ON devices(fingerprint_id);

-- ============================================================================
-- AUDIO FILES TABLE
-- ============================================================================

CREATE TABLE audio_files (
  id VARCHAR(100) PRIMARY KEY,
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  anonymous_id VARCHAR(100),
  phrase_id VARCHAR(20), -- Will add foreign key constraint later if phrases table exists
  
  -- File metadata
  original_name VARCHAR(255),
  stored_path VARCHAR(500),
  file_size INTEGER,
  mime_type VARCHAR(100),
  duration_ms INTEGER,
  
  -- Expiration (files auto-deleted after 24 hours)
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '24 hours'),
  is_deleted BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_audio_files_user_id ON audio_files(user_id);
CREATE INDEX idx_audio_files_anonymous_id ON audio_files(anonymous_id);
CREATE INDEX idx_audio_files_expires_at ON audio_files(expires_at);
CREATE INDEX idx_audio_files_cleanup ON audio_files(is_deleted, expires_at);

-- ============================================================================
-- SUBSCRIPTION EVENTS TABLE (for Stripe webhook tracking)
-- ============================================================================

CREATE TABLE subscription_events (
  id SERIAL PRIMARY KEY,
  stripe_event_id VARCHAR(100) UNIQUE NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
  customer_id VARCHAR(100),
  subscription_id VARCHAR(100),
  
  -- Event data
  event_data JSONB,
  processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_subscription_events_stripe_id ON subscription_events(stripe_event_id);
CREATE INDEX idx_subscription_events_user_id ON subscription_events(user_id);
CREATE INDEX idx_subscription_events_type ON subscription_events(event_type);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- Enable RLS on new tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE audio_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can see their own profile" ON users FOR SELECT 
  USING (auth.jwt() ->> 'userId' = id);

CREATE POLICY "Users can update their own profile" ON users FOR UPDATE 
  USING (auth.jwt() ->> 'userId' = id);

-- User progress policies
CREATE POLICY "Users can see their own progress" ON user_progress FOR SELECT 
  USING (auth.jwt() ->> 'userId' = user_id);

CREATE POLICY "Users can update their own progress" ON user_progress FOR ALL 
  USING (auth.jwt() ->> 'userId' = user_id);

-- Attempts policies
CREATE POLICY "Users can see their own attempts" ON attempts FOR SELECT 
  USING (auth.jwt() ->> 'userId' = user_id);

CREATE POLICY "Users can create their own attempts" ON attempts FOR INSERT 
  WITH CHECK (auth.jwt() ->> 'userId' = user_id);

-- Devices policies  
CREATE POLICY "Users can see their own devices" ON devices FOR SELECT 
  USING (auth.jwt() ->> 'userId' = user_id);

CREATE POLICY "Users can update their own devices" ON devices FOR ALL 
  USING (auth.jwt() ->> 'userId' = user_id);

-- Audio files policies
CREATE POLICY "Users can see their own audio files" ON audio_files FOR SELECT 
  USING (auth.jwt() ->> 'userId' = user_id);

CREATE POLICY "Users can create their own audio files" ON audio_files FOR INSERT 
  WITH CHECK (auth.jwt() ->> 'userId' = user_id);

-- Service role has full access to all tables
CREATE POLICY "Service role full access users" ON users FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role full access user_progress" ON user_progress FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role full access attempts" ON attempts FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role full access devices" ON devices FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role full access audio_files" ON audio_files FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role full access subscription_events" ON subscription_events FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Auto-update timestamps
CREATE TRIGGER users_updated_at 
  BEFORE UPDATE ON users 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER user_progress_updated_at 
  BEFORE UPDATE ON user_progress 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER devices_updated_at 
  BEFORE UPDATE ON devices 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Get or create user progress
CREATE OR REPLACE FUNCTION get_or_create_user_progress(p_user_id VARCHAR)
RETURNS TABLE (
  user_id VARCHAR,
  current_day INTEGER,
  start_date DATE,
  completed_days INTEGER[],
  streak_count INTEGER,
  total_phrases_completed INTEGER,
  current_streak INTEGER,
  total_days INTEGER,
  stamps INTEGER[],
  last_attempt_date DATE
) AS $$
BEGIN
  -- Insert default progress if not exists
  INSERT INTO user_progress (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Return progress data
  RETURN QUERY
  SELECT 
    up.user_id,
    up.current_day,
    up.start_date,
    up.completed_days,
    up.streak_count,
    up.total_phrases_completed,
    up.current_streak,
    up.total_days,
    up.stamps,
    up.last_attempt_date
  FROM user_progress up
  WHERE up.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Check daily attempt limit
CREATE OR REPLACE FUNCTION check_daily_attempt_limit(
  p_user_id VARCHAR,
  p_anonymous_id VARCHAR DEFAULT NULL,
  p_max_attempts INTEGER DEFAULT 3
)
RETURNS TABLE (
  can_attempt BOOLEAN,
  attempts_today INTEGER,
  max_attempts INTEGER,
  reset_date DATE
) AS $$
DECLARE
  v_attempts_today INTEGER := 0;
  v_reset_date DATE := CURRENT_DATE;
BEGIN
  -- Count today's attempts for user or anonymous id
  IF p_user_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_attempts_today
    FROM attempts 
    WHERE user_id = p_user_id 
      AND DATE(created_at) = CURRENT_DATE;
  ELSIF p_anonymous_id IS NOT NULL THEN
    -- Check device-based tracking for anonymous users
    SELECT COALESCE(daily_attempt_count, 0) INTO v_attempts_today
    FROM devices 
    WHERE anonymous_id = p_anonymous_id 
      AND daily_attempt_reset_date = CURRENT_DATE;
    
    -- Reset counter if date changed
    IF NOT FOUND THEN
      v_attempts_today := 0;
    END IF;
  END IF;
  
  RETURN QUERY SELECT 
    v_attempts_today < p_max_attempts,
    v_attempts_today,
    p_max_attempts,
    v_reset_date;
END;
$$ LANGUAGE plpgsql;

-- Clean up expired audio files
CREATE OR REPLACE FUNCTION cleanup_expired_audio_files()
RETURNS TABLE (
  deleted_count INTEGER,
  failed_count INTEGER
) AS $$
DECLARE
  v_deleted_count INTEGER := 0;
  v_failed_count INTEGER := 0;
BEGIN
  -- Mark expired files as deleted
  UPDATE audio_files 
  SET is_deleted = TRUE
  WHERE expires_at <= NOW() 
    AND is_deleted = FALSE;
    
  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  
  RETURN QUERY SELECT v_deleted_count, v_failed_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify all tables created
SELECT 'Complete application schema created successfully' as status;

SELECT 
  schemaname,
  tablename,
  hasindexes,
  hasrules,
  hastriggers
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename IN (
    'users', 'user_progress', 'attempts', 'devices', 
    'audio_files', 'subscription_events', 'phrases',
    'phrase_statistics', 'phrase_categories'
  )
ORDER BY tablename;