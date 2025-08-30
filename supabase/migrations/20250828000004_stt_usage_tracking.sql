-- STT Usage Tracking Migration
-- Creates table for monitoring STT costs and usage patterns

-- STT Usage table for cost monitoring and analytics
CREATE TABLE stt_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  anonymous_id VARCHAR(100),
  
  -- STT Request Details
  provider VARCHAR(50) NOT NULL DEFAULT 'google-cloud', -- 'google-cloud', 'azure', 'aws', 'mock'
  request_id VARCHAR(100), -- Provider-specific request ID for tracking
  
  -- Audio Information
  audio_file_id VARCHAR REFERENCES audio_files(id) ON DELETE SET NULL,
  audio_duration_seconds DECIMAL(6,2) NOT NULL, -- Actual audio duration
  file_size_bytes INTEGER NOT NULL,
  audio_format VARCHAR(20) NOT NULL DEFAULT 'webm', -- 'webm', 'wav', 'mp3', etc.
  
  -- STT Results
  transcript_length INTEGER, -- Number of characters in transcript
  confidence_score DECIMAL(4,3), -- 0.000 to 1.000
  word_count INTEGER, -- Number of words transcribed
  processing_time_ms INTEGER, -- Time taken to process
  
  -- Cost Information
  estimated_cost_usd DECIMAL(10,4) DEFAULT 0.0000, -- Estimated cost in USD
  actual_cost_usd DECIMAL(10,4), -- Actual cost if available from provider
  billing_units DECIMAL(8,2), -- Provider billing units (seconds, requests, etc.)
  
  -- Success/Error Tracking
  success BOOLEAN DEFAULT true,
  error_code VARCHAR(50),
  error_message TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Indexes for performance
  INDEX idx_stt_usage_user_id ON stt_usage(user_id),
  INDEX idx_stt_usage_anonymous_id ON stt_usage(anonymous_id),
  INDEX idx_stt_usage_provider ON stt_usage(provider),
  INDEX idx_stt_usage_created_at ON stt_usage(created_at),
  INDEX idx_stt_usage_success ON stt_usage(success)
);

-- Row Level Security for stt_usage
ALTER TABLE stt_usage ENABLE ROW LEVEL SECURITY;

-- Users can only see their own STT usage
CREATE POLICY "Users can view own STT usage" ON stt_usage FOR SELECT USING (
  auth.uid()::varchar = user_id OR 
  (auth.uid() IS NULL AND anonymous_id IS NOT NULL)
);

-- Service role can access everything
CREATE POLICY "Service role full access stt_usage" ON stt_usage FOR ALL USING (
  auth.jwt() ->> 'role' = 'service_role'
);

-- Function to calculate STT costs
CREATE OR REPLACE FUNCTION calculate_stt_cost(
  p_provider VARCHAR(50),
  p_duration_seconds DECIMAL(6,2),
  p_success BOOLEAN DEFAULT true
)
RETURNS DECIMAL(10,4) AS $$
DECLARE
  cost_per_second DECIMAL(10,6);
  min_billing_unit DECIMAL(6,2);
  billing_duration DECIMAL(6,2);
BEGIN
  -- Return 0 for failed requests
  IF NOT p_success THEN
    RETURN 0.0000;
  END IF;
  
  -- Cost calculation based on provider
  CASE p_provider
    WHEN 'google-cloud' THEN
      -- Google Cloud Speech-to-Text pricing (as of 2024)
      -- Standard model: $0.006 per 15-second interval
      cost_per_second := 0.006 / 15.0;
      min_billing_unit := 15.0;
    WHEN 'azure' THEN
      -- Azure Speech Services pricing
      cost_per_second := 0.004 / 60.0; -- $0.004 per minute
      min_billing_unit := 60.0;
    WHEN 'aws' THEN
      -- AWS Transcribe pricing
      cost_per_second := 0.0004; -- $0.0004 per second
      min_billing_unit := 1.0;
    WHEN 'mock' THEN
      -- Mock service - no cost
      RETURN 0.0000;
    ELSE
      -- Unknown provider
      cost_per_second := 0.0;
      min_billing_unit := 1.0;
  END CASE;
  
  -- Calculate billing duration (rounded up to minimum billing unit)
  billing_duration := GREATEST(p_duration_seconds, min_billing_unit);
  IF min_billing_unit > 1.0 THEN
    billing_duration := CEILING(billing_duration / min_billing_unit) * min_billing_unit;
  END IF;
  
  -- Calculate final cost
  RETURN ROUND(billing_duration * cost_per_second, 4);
END;
$$ LANGUAGE plpgsql;

-- Function to get STT usage statistics
CREATE OR REPLACE FUNCTION get_stt_usage_stats(
  p_user_id VARCHAR(50) DEFAULT NULL,
  p_anonymous_id VARCHAR(100) DEFAULT NULL,
  p_days_back INTEGER DEFAULT 30
)
RETURNS TABLE (
  total_requests BIGINT,
  successful_requests BIGINT,
  total_duration_seconds DECIMAL(10,2),
  total_estimated_cost_usd DECIMAL(10,4),
  avg_confidence DECIMAL(4,3),
  most_used_provider VARCHAR(50)
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_requests,
    COUNT(*) FILTER (WHERE success = true) as successful_requests,
    COALESCE(SUM(audio_duration_seconds), 0) as total_duration_seconds,
    COALESCE(SUM(estimated_cost_usd), 0) as total_estimated_cost_usd,
    AVG(confidence_score) as avg_confidence,
    MODE() WITHIN GROUP (ORDER BY provider) as most_used_provider
  FROM stt_usage
  WHERE 
    created_at >= NOW() - INTERVAL '1 day' * p_days_back
    AND (
      (p_user_id IS NOT NULL AND user_id = p_user_id) OR
      (p_anonymous_id IS NOT NULL AND anonymous_id = p_anonymous_id)
    );
END;
$$ LANGUAGE plpgsql;

-- Function for admin monitoring - daily STT usage summary
CREATE OR REPLACE FUNCTION get_daily_stt_summary(
  p_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  provider VARCHAR(50),
  total_requests BIGINT,
  successful_requests BIGINT,
  total_cost_usd DECIMAL(10,4),
  total_duration_hours DECIMAL(8,2),
  avg_confidence DECIMAL(4,3)
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.provider,
    COUNT(*) as total_requests,
    COUNT(*) FILTER (WHERE s.success = true) as successful_requests,
    COALESCE(SUM(s.estimated_cost_usd), 0) as total_cost_usd,
    COALESCE(SUM(s.audio_duration_seconds) / 3600.0, 0) as total_duration_hours,
    AVG(s.confidence_score) as avg_confidence
  FROM stt_usage s
  WHERE DATE(s.created_at) = p_date
  GROUP BY s.provider
  ORDER BY total_requests DESC;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically calculate cost when inserting STT usage
CREATE OR REPLACE FUNCTION auto_calculate_stt_cost()
RETURNS TRIGGER AS $$
BEGIN
  -- Only calculate if estimated_cost_usd is not already set
  IF NEW.estimated_cost_usd IS NULL OR NEW.estimated_cost_usd = 0.0000 THEN
    NEW.estimated_cost_usd := calculate_stt_cost(
      NEW.provider, 
      NEW.audio_duration_seconds, 
      NEW.success
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_auto_calculate_stt_cost
  BEFORE INSERT ON stt_usage
  FOR EACH ROW
  EXECUTE FUNCTION auto_calculate_stt_cost();

-- Create indexes for better performance
CREATE INDEX idx_stt_usage_cost ON stt_usage(estimated_cost_usd) WHERE success = true;
CREATE INDEX idx_stt_usage_provider_date ON stt_usage(provider, DATE(created_at));
CREATE INDEX idx_stt_usage_duration ON stt_usage(audio_duration_seconds);

-- Sample data for testing (optional)
-- INSERT INTO stt_usage (
--   user_id, provider, audio_duration_seconds, 
--   confidence_score, word_count, success
-- ) VALUES 
-- ('test_user', 'google-cloud', 3.5, 0.92, 6, true),
-- ('test_user', 'google-cloud', 2.8, 0.85, 4, true),
-- ('test_user', 'mock', 4.2, 0.88, 7, true);

COMMENT ON TABLE stt_usage IS 'Tracks STT service usage for cost monitoring and analytics';
COMMENT ON FUNCTION calculate_stt_cost IS 'Calculates estimated STT cost based on provider and duration';
COMMENT ON FUNCTION get_stt_usage_stats IS 'Gets STT usage statistics for a user over specified time period';
COMMENT ON FUNCTION get_daily_stt_summary IS 'Gets daily STT usage summary for admin monitoring';