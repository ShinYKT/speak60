-- Security Hardening Migration
-- Implements comprehensive security audit, monitoring, and compliance features

-- Security audit table for tracking all security-related events
CREATE TABLE security_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Event classification
  event_type VARCHAR(50) NOT NULL, -- 'login', 'logout', 'api_access', 'data_access', 'security_violation', etc.
  severity VARCHAR(20) DEFAULT 'info', -- 'info', 'warning', 'error', 'critical'
  category VARCHAR(30) NOT NULL, -- 'authentication', 'authorization', 'data_protection', 'api_security'
  
  -- User and session information
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
  anonymous_id VARCHAR(100),
  session_id VARCHAR(100),
  
  -- Request context
  ip_address INET,
  user_agent TEXT,
  request_url TEXT,
  request_method VARCHAR(10),
  
  -- Event details
  event_data JSONB DEFAULT '{}',
  success BOOLEAN DEFAULT true,
  error_message TEXT,
  
  -- Threat detection
  threat_level VARCHAR(20) DEFAULT 'none', -- 'none', 'low', 'medium', 'high', 'critical'
  blocked BOOLEAN DEFAULT FALSE,
  
  -- Timestamps
  occurred_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_severity CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  CONSTRAINT valid_threat_level CHECK (threat_level IN ('none', 'low', 'medium', 'high', 'critical'))
);

-- Create indexes for performance and security queries
CREATE INDEX idx_security_audit_event_type ON security_audit(event_type);
CREATE INDEX idx_security_audit_severity ON security_audit(severity);
CREATE INDEX idx_security_audit_user_id ON security_audit(user_id);
CREATE INDEX idx_security_audit_ip_address ON security_audit(ip_address);
CREATE INDEX idx_security_audit_occurred_at ON security_audit(occurred_at DESC);
CREATE INDEX idx_security_audit_threat_level ON security_audit(threat_level) WHERE threat_level != 'none';
CREATE INDEX idx_security_audit_blocked ON security_audit(blocked) WHERE blocked = TRUE;

-- Rate limiting table for tracking API usage and preventing abuse
CREATE TABLE rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Identifier (can be IP, user_id, or anonymous_id)
  identifier_type VARCHAR(20) NOT NULL, -- 'ip', 'user_id', 'anonymous_id'
  identifier_value VARCHAR(100) NOT NULL,
  
  -- Rate limiting context
  endpoint VARCHAR(100) NOT NULL,
  action VARCHAR(50) NOT NULL, -- 'api_call', 'scoring', 'authentication', etc.
  
  -- Counters
  requests_count INTEGER DEFAULT 1,
  window_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  window_duration_seconds INTEGER DEFAULT 3600, -- 1 hour default
  
  -- Rate limit configuration
  max_requests INTEGER NOT NULL,
  blocked_until TIMESTAMP WITH TIME ZONE,
  
  -- Timestamps
  last_request_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Unique constraint per identifier and endpoint
  UNIQUE(identifier_type, identifier_value, endpoint, action)
);

CREATE INDEX idx_rate_limits_identifier ON rate_limits(identifier_type, identifier_value);
CREATE INDEX idx_rate_limits_endpoint ON rate_limits(endpoint);
CREATE INDEX idx_rate_limits_blocked_until ON rate_limits(blocked_until) WHERE blocked_until IS NOT NULL;

-- GDPR compliance table for tracking consent and data processing
CREATE TABLE data_consent (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- User identification
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  anonymous_id VARCHAR(100),
  email VARCHAR(255),
  
  -- Consent details
  consent_type VARCHAR(50) NOT NULL, -- 'audio_processing', 'analytics', 'marketing', etc.
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  consent_version VARCHAR(10) NOT NULL DEFAULT '1.0',
  
  -- Legal basis
  legal_basis VARCHAR(50) NOT NULL, -- 'consent', 'legitimate_interest', 'contract', etc.
  purpose TEXT NOT NULL,
  
  -- Consent management
  consent_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  withdrawal_date TIMESTAMP WITH TIME ZONE,
  expiry_date TIMESTAMP WITH TIME ZONE,
  
  -- Source tracking
  consent_source VARCHAR(50) DEFAULT 'web_app', -- 'web_app', 'api', 'email', etc.
  ip_address INET,
  user_agent TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_data_consent_user_id ON data_consent(user_id);
CREATE INDEX idx_data_consent_anonymous_id ON data_consent(anonymous_id);
CREATE INDEX idx_data_consent_type ON data_consent(consent_type);
CREATE INDEX idx_data_consent_given ON data_consent(consent_given);

-- Data retention policy table
CREATE TABLE data_retention_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Policy identification
  policy_name VARCHAR(100) NOT NULL UNIQUE,
  data_type VARCHAR(50) NOT NULL, -- 'audio_files', 'user_data', 'logs', etc.
  table_name VARCHAR(50),
  
  -- Retention settings
  retention_days INTEGER NOT NULL,
  auto_delete BOOLEAN DEFAULT TRUE,
  delete_method VARCHAR(20) DEFAULT 'soft', -- 'soft', 'hard'
  
  -- Policy details
  description TEXT,
  legal_requirement TEXT,
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default retention policies
INSERT INTO data_retention_policies (policy_name, data_type, table_name, retention_days, description) VALUES
  ('audio_files_24h', 'audio_files', 'audio_files', 1, 'Audio files must be deleted within 24 hours'),
  ('user_logs_90d', 'security_logs', 'security_audit', 90, 'Security audit logs retained for 90 days'),
  ('billing_records_7y', 'billing_data', 'billing_history', 2555, 'Billing records retained for 7 years (legal requirement)'),
  ('anonymous_data_30d', 'anonymous_data', 'anonymous_attempts', 30, 'Anonymous user data retained for 30 days');

-- Encryption key management table (for storing key metadata, not actual keys)
CREATE TABLE encryption_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Key identification
  key_id VARCHAR(100) NOT NULL UNIQUE,
  key_purpose VARCHAR(50) NOT NULL, -- 'audio_files', 'user_data', 'session', etc.
  
  -- Key metadata (DO NOT store actual keys here)
  algorithm VARCHAR(50) NOT NULL DEFAULT 'AES-256-GCM',
  key_length INTEGER NOT NULL DEFAULT 256,
  
  -- Key lifecycle
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  activated_at TIMESTAMP WITH TIME ZONE,
  rotated_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  
  -- Status
  status VARCHAR(20) DEFAULT 'active', -- 'pending', 'active', 'rotated', 'expired'
  
  -- Usage tracking
  usage_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT valid_key_status CHECK (status IN ('pending', 'active', 'rotated', 'expired'))
);

CREATE INDEX idx_encryption_keys_purpose ON encryption_keys(key_purpose);
CREATE INDEX idx_encryption_keys_status ON encryption_keys(status);

-- Row Level Security Policies
ALTER TABLE security_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_consent ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_retention_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE encryption_keys ENABLE ROW LEVEL SECURITY;

-- Security audit policies
CREATE POLICY "Users can view their own security audit logs" ON security_audit FOR SELECT USING (
  auth.uid()::varchar = user_id OR 
  (auth.uid() IS NULL AND anonymous_id IS NOT NULL)
);

CREATE POLICY "Service role full access security_audit" ON security_audit FOR ALL USING (
  auth.jwt() ->> 'role' = 'service_role'
);

-- Data consent policies
CREATE POLICY "Users can view own consent records" ON data_consent FOR SELECT USING (
  auth.uid()::varchar = user_id OR 
  (auth.uid() IS NULL AND anonymous_id IS NOT NULL)
);

CREATE POLICY "Users can update own consent" ON data_consent FOR UPDATE USING (
  auth.uid()::varchar = user_id
) WITH CHECK (
  auth.uid()::varchar = user_id
);

CREATE POLICY "Service role full access data_consent" ON data_consent FOR ALL USING (
  auth.jwt() ->> 'role' = 'service_role'
);

-- Service-only policies for other tables
CREATE POLICY "Service role only rate_limits" ON rate_limits FOR ALL USING (
  auth.jwt() ->> 'role' = 'service_role'
);

CREATE POLICY "Service role only retention_policies" ON data_retention_policies FOR ALL USING (
  auth.jwt() ->> 'role' = 'service_role'
);

CREATE POLICY "Service role only encryption_keys" ON encryption_keys FOR ALL USING (
  auth.jwt() ->> 'role' = 'service_role'
);

-- Functions for security operations

-- Function to log security events
CREATE OR REPLACE FUNCTION log_security_event(
  p_event_type VARCHAR(50),
  p_category VARCHAR(30),
  p_user_id VARCHAR(50) DEFAULT NULL,
  p_anonymous_id VARCHAR(100) DEFAULT NULL,
  p_ip_address TEXT DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_request_url TEXT DEFAULT NULL,
  p_event_data JSONB DEFAULT '{}',
  p_severity VARCHAR(20) DEFAULT 'info',
  p_success BOOLEAN DEFAULT TRUE,
  p_threat_level VARCHAR(20) DEFAULT 'none'
)
RETURNS UUID AS $$
DECLARE
  audit_id UUID;
BEGIN
  INSERT INTO security_audit (
    event_type,
    category,
    user_id,
    anonymous_id,
    ip_address,
    user_agent,
    request_url,
    event_data,
    severity,
    success,
    threat_level
  ) VALUES (
    p_event_type,
    p_category,
    p_user_id,
    p_anonymous_id,
    p_ip_address::INET,
    p_user_agent,
    p_request_url,
    p_event_data,
    p_severity,
    p_success,
    p_threat_level
  ) RETURNING id INTO audit_id;
  
  RETURN audit_id;
END;
$$ LANGUAGE plpgsql;

-- Function to check rate limits
CREATE OR REPLACE FUNCTION check_rate_limit(
  p_identifier_type VARCHAR(20),
  p_identifier_value VARCHAR(100),
  p_endpoint VARCHAR(100),
  p_action VARCHAR(50),
  p_max_requests INTEGER DEFAULT 100,
  p_window_seconds INTEGER DEFAULT 3600
)
RETURNS TABLE (
  allowed BOOLEAN,
  remaining_requests INTEGER,
  reset_time TIMESTAMP WITH TIME ZONE
) AS $$
DECLARE
  rate_record rate_limits%ROWTYPE;
  current_time TIMESTAMP WITH TIME ZONE := NOW();
BEGIN
  -- Get or create rate limit record
  SELECT * INTO rate_record
  FROM rate_limits
  WHERE identifier_type = p_identifier_type
  AND identifier_value = p_identifier_value
  AND endpoint = p_endpoint
  AND action = p_action;
  
  IF rate_record.id IS NULL THEN
    -- Create new rate limit record
    INSERT INTO rate_limits (
      identifier_type,
      identifier_value,
      endpoint,
      action,
      requests_count,
      max_requests,
      window_duration_seconds
    ) VALUES (
      p_identifier_type,
      p_identifier_value,
      p_endpoint,
      p_action,
      1,
      p_max_requests,
      p_window_seconds
    ) RETURNING * INTO rate_record;
    
    RETURN QUERY SELECT TRUE, (p_max_requests - 1), (current_time + (p_window_seconds || ' seconds')::INTERVAL);
    RETURN;
  END IF;
  
  -- Check if window has expired
  IF current_time > (rate_record.window_start + (rate_record.window_duration_seconds || ' seconds')::INTERVAL) THEN
    -- Reset window
    UPDATE rate_limits
    SET 
      requests_count = 1,
      window_start = current_time,
      last_request_at = current_time
    WHERE id = rate_record.id;
    
    RETURN QUERY SELECT TRUE, (p_max_requests - 1), (current_time + (p_window_seconds || ' seconds')::INTERVAL);
    RETURN;
  END IF;
  
  -- Check if rate limit exceeded
  IF rate_record.requests_count >= rate_record.max_requests THEN
    RETURN QUERY SELECT FALSE, 0, (rate_record.window_start + (rate_record.window_duration_seconds || ' seconds')::INTERVAL);
    RETURN;
  END IF;
  
  -- Increment counter
  UPDATE rate_limits
  SET 
    requests_count = requests_count + 1,
    last_request_at = current_time
  WHERE id = rate_record.id;
  
  RETURN QUERY SELECT TRUE, (rate_record.max_requests - rate_record.requests_count - 1), (rate_record.window_start + (rate_record.window_duration_seconds || ' seconds')::INTERVAL);
END;
$$ LANGUAGE plpgsql;

-- Function to detect suspicious activity
CREATE OR REPLACE FUNCTION detect_suspicious_activity(
  p_user_id VARCHAR(50) DEFAULT NULL,
  p_anonymous_id VARCHAR(100) DEFAULT NULL,
  p_ip_address TEXT DEFAULT NULL,
  p_hours_back INTEGER DEFAULT 1
)
RETURNS TABLE (
  threat_detected BOOLEAN,
  threat_level VARCHAR(20),
  threat_details JSONB
) AS $$
DECLARE
  failed_logins INTEGER := 0;
  rapid_requests INTEGER := 0;
  threat_score INTEGER := 0;
  details JSONB := '{}';
BEGIN
  -- Count failed login attempts
  SELECT COUNT(*) INTO failed_logins
  FROM security_audit
  WHERE event_type = 'login'
  AND success = FALSE
  AND (
    (p_user_id IS NOT NULL AND user_id = p_user_id) OR
    (p_anonymous_id IS NOT NULL AND anonymous_id = p_anonymous_id) OR
    (p_ip_address IS NOT NULL AND ip_address::TEXT = p_ip_address)
  )
  AND occurred_at > NOW() - (p_hours_back || ' hours')::INTERVAL;
  
  -- Count rapid API requests
  SELECT COUNT(*) INTO rapid_requests
  FROM security_audit
  WHERE category = 'api_security'
  AND (
    (p_user_id IS NOT NULL AND user_id = p_user_id) OR
    (p_anonymous_id IS NOT NULL AND anonymous_id = p_anonymous_id) OR
    (p_ip_address IS NOT NULL AND ip_address::TEXT = p_ip_address)
  )
  AND occurred_at > NOW() - '10 minutes'::INTERVAL;
  
  -- Calculate threat score
  threat_score := failed_logins * 10 + GREATEST(0, rapid_requests - 50);
  
  details := jsonb_build_object(
    'failed_logins', failed_logins,
    'rapid_requests', rapid_requests,
    'threat_score', threat_score
  );
  
  -- Determine threat level
  IF threat_score >= 100 THEN
    RETURN QUERY SELECT TRUE, 'critical'::VARCHAR(20), details;
  ELSIF threat_score >= 50 THEN
    RETURN QUERY SELECT TRUE, 'high'::VARCHAR(20), details;
  ELSIF threat_score >= 20 THEN
    RETURN QUERY SELECT TRUE, 'medium'::VARCHAR(20), details;
  ELSIF threat_score >= 5 THEN
    RETURN QUERY SELECT TRUE, 'low'::VARCHAR(20), details;
  ELSE
    RETURN QUERY SELECT FALSE, 'none'::VARCHAR(20), details;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function for GDPR data export
CREATE OR REPLACE FUNCTION export_user_data(p_user_id VARCHAR(50))
RETURNS JSONB AS $$
DECLARE
  user_data JSONB := '{}';
  user_info RECORD;
  scoring_data JSONB;
  consent_data JSONB;
  audit_data JSONB;
BEGIN
  -- Get user information
  SELECT * INTO user_info FROM users WHERE id = p_user_id;
  
  IF user_info.id IS NULL THEN
    RETURN jsonb_build_object('error', 'User not found');
  END IF;
  
  -- Build user data export
  user_data := jsonb_build_object(
    'user_info', to_jsonb(user_info),
    'export_date', NOW()::TEXT,
    'data_types', jsonb_build_array('profile', 'scoring_history', 'consent_records', 'audit_logs')
  );
  
  -- Get scoring attempts
  SELECT jsonb_agg(to_jsonb(sa)) INTO scoring_data
  FROM scoring_attempts sa
  WHERE sa.user_id = p_user_id;
  
  user_data := user_data || jsonb_build_object('scoring_history', COALESCE(scoring_data, '[]'::jsonb));
  
  -- Get consent records
  SELECT jsonb_agg(to_jsonb(dc)) INTO consent_data
  FROM data_consent dc
  WHERE dc.user_id = p_user_id;
  
  user_data := user_data || jsonb_build_object('consent_records', COALESCE(consent_data, '[]'::jsonb));
  
  -- Get audit logs (last 90 days only)
  SELECT jsonb_agg(to_jsonb(sa)) INTO audit_data
  FROM security_audit sa
  WHERE sa.user_id = p_user_id
  AND sa.occurred_at > NOW() - '90 days'::INTERVAL;
  
  user_data := user_data || jsonb_build_object('audit_logs', COALESCE(audit_data, '[]'::jsonb));
  
  RETURN user_data;
END;
$$ LANGUAGE plpgsql;

-- Trigger for automatic cleanup
CREATE OR REPLACE FUNCTION cleanup_expired_data()
RETURNS void AS $$
BEGIN
  -- Delete expired audio files (24 hours)
  DELETE FROM audio_files 
  WHERE expires_at < NOW() 
  AND deleted_at IS NULL;
  
  -- Delete old security audit logs (90 days)
  DELETE FROM security_audit 
  WHERE occurred_at < NOW() - '90 days'::INTERVAL;
  
  -- Delete old rate limit records (7 days)
  DELETE FROM rate_limits 
  WHERE created_at < NOW() - '7 days'::INTERVAL;
  
  -- Log cleanup activity
  PERFORM log_security_event(
    'data_cleanup',
    'data_protection',
    NULL,
    NULL,
    NULL,
    'system',
    NULL,
    '{"cleanup_type": "automatic_retention_policy"}'::JSONB,
    'info',
    TRUE,
    'none'
  );
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE security_audit IS 'Comprehensive security audit log for all security-related events';
COMMENT ON TABLE rate_limits IS 'Rate limiting tracking for API abuse prevention';
COMMENT ON TABLE data_consent IS 'GDPR compliance tracking for user consent and data processing';
COMMENT ON TABLE data_retention_policies IS 'Automated data retention and cleanup policies';
COMMENT ON FUNCTION log_security_event IS 'Logs security events with threat level assessment';
COMMENT ON FUNCTION check_rate_limit IS 'Implements flexible rate limiting with configurable windows';
COMMENT ON FUNCTION detect_suspicious_activity IS 'Detects potential security threats based on activity patterns';
COMMENT ON FUNCTION export_user_data IS 'GDPR compliance function for user data export';