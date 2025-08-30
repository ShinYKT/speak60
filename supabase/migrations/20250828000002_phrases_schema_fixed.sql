-- ============================================================================
-- Speak60 Phrases Database Schema - Fixed Version
-- ============================================================================
-- Phrase management for 365-day learning curriculum

-- ============================================================================
-- CREATE UPDATE FUNCTION (Required for triggers)
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- PHRASES TABLE
-- ============================================================================

CREATE TABLE phrases (
  id VARCHAR(20) PRIMARY KEY,
  day_index INTEGER NOT NULL UNIQUE CHECK (day_index >= 1 AND day_index <= 365),
  
  -- Content
  text TEXT NOT NULL,
  japanese TEXT NOT NULL,
  pronunciation TEXT,
  tips TEXT,
  
  -- Classification
  category VARCHAR(50) NOT NULL,
  difficulty INTEGER NOT NULL CHECK (difficulty >= 1 AND difficulty <= 5),
  level VARCHAR(20) NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  theme VARCHAR(50),
  voice VARCHAR(20) NOT NULL,
  
  -- Metadata
  word_count INTEGER,
  estimated_duration DECIMAL(3,1), -- seconds
  is_active BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_phrases_day_index ON phrases(day_index);
CREATE INDEX idx_phrases_category ON phrases(category);
CREATE INDEX idx_phrases_level ON phrases(level);
CREATE INDEX idx_phrases_difficulty ON phrases(difficulty);
CREATE INDEX idx_phrases_voice ON phrases(voice);
CREATE INDEX idx_phrases_active ON phrases(is_active) WHERE is_active = true;

-- ============================================================================
-- PHRASE STATISTICS TABLE
-- ============================================================================

CREATE TABLE phrase_statistics (
  phrase_id VARCHAR(20) PRIMARY KEY REFERENCES phrases(id) ON DELETE CASCADE,
  
  -- Usage statistics
  total_attempts INTEGER DEFAULT 0,
  successful_attempts INTEGER DEFAULT 0,
  average_score DECIMAL(5,2),
  
  -- Performance metrics
  average_completion_time DECIMAL(5,2), -- seconds
  skip_rate DECIMAL(3,2), -- percentage
  
  -- Learning effectiveness
  difficulty_rating DECIMAL(3,2), -- user feedback based
  effectiveness_score DECIMAL(3,2), -- calculated metric
  
  last_calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- PHRASE CATEGORIES TABLE
-- ============================================================================

CREATE TABLE phrase_categories (
  name VARCHAR(50) PRIMARY KEY,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  color_code VARCHAR(7), -- hex color
  sort_order INTEGER,
  is_active BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default categories
INSERT INTO phrase_categories (name, display_name, description, color_code, sort_order) VALUES
('greeting', '挨拶', '日常的な挨拶表現', '#4F46E5', 1),
('introduction', '自己紹介', '自分を紹介する表現', '#7C3AED', 2),
('response', '返答', 'よくある返答パターン', '#DC2626', 3),
('farewell', '別れの挨拶', '別れる時の表現', '#059669', 4),
('apology', '謝罪', '謝る時の表現', '#DC2626', 5),
('attention', '注意を引く', '相手の注意を引く表現', '#D97706', 6),
('language', '言語', '言語学習に関する表現', '#7C2D12', 7),
('time', '時間', '時間に関する表現', '#1D4ED8', 8),
('weather', '天気', '天気に関する表現', '#0891B2', 9),
('feeling', '気持ち', '感情を表す表現', '#BE185D', 10),
('food', '食べ物', '食事に関する表現', '#EA580C', 11),
('location', '場所', '場所に関する表現', '#16A34A', 12),
('transportation', '交通', '移動に関する表現', '#2563EB', 13),
('social', 'ソーシャル', '社交的な表現', '#9333EA', 14),
('shopping', '買い物', '買い物に関する表現', '#C2410C', 15),
('travel', '旅行', '旅行に関する表現', '#0D9488', 16),
('work', '仕事', '仕事に関する表現', '#7C2D12', 17),
('digital', 'デジタル', 'デジタル関連の表現', '#4338CA', 18),
('technology', 'テクノロジー', '技術に関する表現', '#1E40AF', 19),
('money', 'お金', '金銭に関する表現', '#15803D', 20),
('general', '一般', '一般的な表現', '#374151', 21),
('education', '教育', '教育に関する表現', '#7C3AED', 22),
('health', '健康', '健康に関する表現', '#DC2626', 23),
('medical', '医療', '医療に関する表現', '#B91C1C', 24),
('emergency', '緊急', '緊急時の表現', '#EF4444', 25),
('career', 'キャリア', 'キャリアに関する表現', '#059669', 26),
('business', 'ビジネス', 'ビジネス関連の表現', '#1F2937', 27),
('request', '依頼', '何かを頼む表現', '#0369A1', 28),
('home', '家庭', '家庭に関する表現', '#A3A3A3', 29),
('offer', '提案', '何かを提案する表現', '#16A34A', 30),
('opinion', '意見', '意見を述べる表現', '#7C3AED', 31),
('family', '家族', '家族に関する表現', '#DC2626', 32),
('hobby', '趣味', '趣味に関する表現', '#EA580C', 33),
('entertainment', '娯楽', '娯楽に関する表現', '#D97706', 34),
('environment', '環境', '環境に関する表現', '#16A34A', 35),
('advanced', '上級', '上級者向けの表現', '#374151', 36),
('culture', '文化', '文化に関する表現', '#BE185D', 37),
('news', 'ニュース', 'ニュースに関する表現', '#1F2937', 38);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- Enable RLS
ALTER TABLE phrases ENABLE ROW LEVEL SECURITY;
ALTER TABLE phrase_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE phrase_categories ENABLE ROW LEVEL SECURITY;

-- Public read access for phrases (anyone can read phrases)
CREATE POLICY "Public read access for phrases" ON phrases FOR SELECT 
  USING (is_active = true);

-- Service role full access
CREATE POLICY "Service role full access phrases" ON phrases FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role full access phrase_statistics" ON phrase_statistics FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

-- Public read access for categories
CREATE POLICY "Public read access for categories" ON phrase_categories FOR SELECT 
  USING (is_active = true);

CREATE POLICY "Service role full access categories" ON phrase_categories FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Auto-update timestamps
CREATE TRIGGER phrases_updated_at 
  BEFORE UPDATE ON phrases 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER phrase_statistics_updated_at 
  BEFORE UPDATE ON phrase_statistics 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Get phrase by day with statistics
CREATE OR REPLACE FUNCTION get_phrase_by_day(p_day_index INTEGER)
RETURNS TABLE (
  id VARCHAR,
  day_index INTEGER,
  text TEXT,
  japanese TEXT,
  pronunciation TEXT,
  tips TEXT,
  category VARCHAR,
  difficulty INTEGER,
  level VARCHAR,
  theme VARCHAR,
  voice VARCHAR,
  total_attempts INTEGER,
  average_score DECIMAL,
  effectiveness_score DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.day_index,
    p.text,
    p.japanese,
    p.pronunciation,
    p.tips,
    p.category,
    p.difficulty,
    p.level,
    p.theme,
    p.voice,
    COALESCE(ps.total_attempts, 0) as total_attempts,
    ps.average_score,
    ps.effectiveness_score
  FROM phrases p
  LEFT JOIN phrase_statistics ps ON p.id = ps.phrase_id
  WHERE p.day_index = p_day_index 
    AND p.is_active = true;
END;
$$ LANGUAGE plpgsql;

-- Update phrase statistics
CREATE OR REPLACE FUNCTION update_phrase_statistics(
  p_phrase_id VARCHAR,
  p_score INTEGER,
  p_completion_time DECIMAL,
  p_was_skipped BOOLEAN DEFAULT FALSE
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO phrase_statistics (phrase_id, total_attempts, successful_attempts, average_score, average_completion_time)
  VALUES (p_phrase_id, 1, CASE WHEN p_score >= 60 THEN 1 ELSE 0 END, p_score, p_completion_time)
  ON CONFLICT (phrase_id) 
  DO UPDATE SET
    total_attempts = phrase_statistics.total_attempts + 1,
    successful_attempts = phrase_statistics.successful_attempts + CASE WHEN p_score >= 60 THEN 1 ELSE 0 END,
    average_score = (phrase_statistics.average_score * phrase_statistics.total_attempts + p_score) / (phrase_statistics.total_attempts + 1),
    average_completion_time = (phrase_statistics.average_completion_time * phrase_statistics.total_attempts + p_completion_time) / (phrase_statistics.total_attempts + 1),
    skip_rate = CASE 
      WHEN p_was_skipped THEN (phrase_statistics.skip_rate * phrase_statistics.total_attempts + 100) / (phrase_statistics.total_attempts + 1)
      ELSE (phrase_statistics.skip_rate * phrase_statistics.total_attempts) / (phrase_statistics.total_attempts + 1)
    END,
    last_calculated_at = NOW(),
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- Get phrases by category
CREATE OR REPLACE FUNCTION get_phrases_by_category(p_category VARCHAR)
RETURNS TABLE (
  id VARCHAR,
  day_index INTEGER,
  text TEXT,
  japanese TEXT,
  difficulty INTEGER,
  level VARCHAR
) AS $$
BEGIN
  RETURN QUERY
  SELECT p.id, p.day_index, p.text, p.japanese, p.difficulty, p.level
  FROM phrases p
  WHERE p.category = p_category 
    AND p.is_active = true
  ORDER BY p.day_index;
END;
$$ LANGUAGE plpgsql;

-- Search phrases
CREATE OR REPLACE FUNCTION search_phrases(p_query TEXT)
RETURNS TABLE (
  id VARCHAR,
  day_index INTEGER,
  text TEXT,
  japanese TEXT,
  category VARCHAR,
  relevance REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id, 
    p.day_index, 
    p.text, 
    p.japanese, 
    p.category,
    ts_rank(to_tsvector('english', p.text || ' ' || p.japanese), plainto_tsquery('english', p_query)) as relevance
  FROM phrases p
  WHERE p.is_active = true
    AND (
      p.text ILIKE '%' || p_query || '%'
      OR p.japanese ILIKE '%' || p_query || '%'
      OR to_tsvector('english', p.text || ' ' || p.japanese) @@ plainto_tsquery('english', p_query)
    )
  ORDER BY relevance DESC, p.day_index;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify schema creation
SELECT 'Phrases tables created successfully' as status;