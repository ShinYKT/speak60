-- Enhanced vocabulary management system with tag support
-- Migration: 002_vocabulary_with_tags.sql
-- This replaces the previous vocabulary tables with tag functionality

-- Drop existing tables if they exist (for clean migration)
DROP TABLE IF EXISTS vocabulary_meanings CASCADE;
DROP TABLE IF EXISTS vocabulary CASCADE;
DROP TYPE IF EXISTS vocabulary_category CASCADE;
DROP TYPE IF EXISTS cefr_level CASCADE;
DROP TYPE IF EXISTS vocabulary_source CASCADE;

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Categories enum
CREATE TYPE vocabulary_category AS ENUM (
  'basic',        -- 基礎語彙（冠詞、前置詞等）
  'actions',      -- 動作・行為
  'emotions',     -- 感情・心理
  'descriptions', -- 形容・特徴
  'time_space',   -- 時間・空間
  'people',       -- 人物・職業
  'things',       -- 物・道具
  'nature',       -- 自然・天候
  'food',         -- 食物・飲料
  'home',         -- 家庭・生活
  'work',         -- 仕事・学習
  'society'       -- 社会・文化
);

-- CEFR difficulty levels
CREATE TYPE cefr_level AS ENUM (
  'A1',   -- 初級前半（最重要500語）
  'A2',   -- 初級後半（基礎1000語）
  'B1',   -- 中級前半（日常2000語）
  'B2',   -- 中級後半（学術3000語）
  'C1',   -- 上級前半（専門4000語）
  'C2'    -- 上級後半（高度語彙）
);

-- Data source tracking
CREATE TYPE vocabulary_source AS ENUM (
  'manual',     -- 手動入力
  'generated',  -- API生成
  'imported',   -- 一括インポート
  'oxford'      -- Oxford辞書
);

-- Tags table for flexible word classification
CREATE TABLE vocabulary_tags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL UNIQUE,
  name_ja VARCHAR(100) NOT NULL, -- 日本語表示名
  description TEXT,
  description_ja TEXT,
  color VARCHAR(7) DEFAULT '#3B82F6', -- HEX color for UI display
  is_system BOOLEAN DEFAULT false, -- システムタグ（削除不可）
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Main vocabulary table
CREATE TABLE vocabulary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  word VARCHAR(100) NOT NULL UNIQUE,
  phonetic VARCHAR(200),
  audio_url TEXT,
  part_of_speech VARCHAR(50) NOT NULL,
  
  -- Primary definition and translation
  definition TEXT NOT NULL,
  definition_ja TEXT,
  example TEXT,
  example_ja TEXT,
  
  -- Classification
  category vocabulary_category NOT NULL,
  difficulty cefr_level NOT NULL,
  
  -- Metadata for enhanced categorization
  frequency_rank INTEGER,  -- COCA frequency rank
  syllable_count INTEGER DEFAULT 1,
  word_length INTEGER NOT NULL,
  
  -- Administrative fields
  source vocabulary_source DEFAULT 'generated',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Additional metadata stored as JSONB for flexibility
  metadata JSONB DEFAULT '{}',
  
  -- Traditional arrays for compatibility
  synonyms TEXT[], -- Array of synonyms
  antonyms TEXT[]  -- Array of antonyms
);

-- Extended meanings table for words with multiple definitions
CREATE TABLE vocabulary_meanings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vocabulary_id UUID REFERENCES vocabulary(id) ON DELETE CASCADE,
  part_of_speech VARCHAR(50) NOT NULL,
  definition TEXT NOT NULL,
  definition_ja TEXT,
  example TEXT,
  example_ja TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Many-to-many relationship between vocabulary and tags
CREATE TABLE vocabulary_word_tags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vocabulary_id UUID REFERENCES vocabulary(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES vocabulary_tags(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(vocabulary_id, tag_id) -- Prevent duplicate tag assignments
);

-- Indexes for performance
CREATE INDEX idx_vocabulary_word ON vocabulary(word);
CREATE INDEX idx_vocabulary_category ON vocabulary(category);
CREATE INDEX idx_vocabulary_difficulty ON vocabulary(difficulty);
CREATE INDEX idx_vocabulary_part_of_speech ON vocabulary(part_of_speech);
CREATE INDEX idx_vocabulary_active ON vocabulary(is_active);
CREATE INDEX idx_vocabulary_source ON vocabulary(source);
CREATE INDEX idx_vocabulary_frequency ON vocabulary(frequency_rank);
CREATE INDEX idx_vocabulary_created_at ON vocabulary(created_at);
CREATE INDEX idx_vocabulary_metadata ON vocabulary USING gin(metadata);

CREATE INDEX idx_meanings_vocabulary_id ON vocabulary_meanings(vocabulary_id);
CREATE INDEX idx_meanings_order ON vocabulary_meanings(vocabulary_id, order_index);

CREATE INDEX idx_tags_name ON vocabulary_tags(name);
CREATE INDEX idx_tags_system ON vocabulary_tags(is_system);

CREATE INDEX idx_word_tags_vocabulary ON vocabulary_word_tags(vocabulary_id);
CREATE INDEX idx_word_tags_tag ON vocabulary_word_tags(tag_id);

-- Function to automatically update word_length
CREATE OR REPLACE FUNCTION set_word_length()
RETURNS TRIGGER AS $$
BEGIN
  NEW.word_length = LENGTH(NEW.word);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically set word_length
CREATE TRIGGER trigger_set_word_length
  BEFORE INSERT OR UPDATE ON vocabulary
  FOR EACH ROW
  EXECUTE FUNCTION set_word_length();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to update updated_at
CREATE TRIGGER trigger_vocabulary_updated_at
  BEFORE UPDATE ON vocabulary
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_tags_updated_at
  BEFORE UPDATE ON vocabulary_tags
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS)
ALTER TABLE vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_meanings ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_word_tags ENABLE ROW LEVEL SECURITY;

-- Admin policies (can do everything)
CREATE POLICY "Admin can manage vocabulary" ON vocabulary
  FOR ALL USING (true);

CREATE POLICY "Admin can manage meanings" ON vocabulary_meanings
  FOR ALL USING (true);

CREATE POLICY "Admin can manage tags" ON vocabulary_tags
  FOR ALL USING (true);

CREATE POLICY "Admin can manage word tags" ON vocabulary_word_tags
  FOR ALL USING (true);

-- Public read access policies
CREATE POLICY "Public read vocabulary" ON vocabulary
  FOR SELECT USING (is_active = true);

CREATE POLICY "Public read meanings" ON vocabulary_meanings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM vocabulary v 
      WHERE v.id = vocabulary_meanings.vocabulary_id 
      AND v.is_active = true
    )
  );

CREATE POLICY "Public read tags" ON vocabulary_tags
  FOR SELECT USING (true);

CREATE POLICY "Public read word tags" ON vocabulary_word_tags
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM vocabulary v 
      WHERE v.id = vocabulary_word_tags.vocabulary_id 
      AND v.is_active = true
    )
  );

-- Insert system tags
INSERT INTO vocabulary_tags (name, name_ja, description, description_ja, color, is_system) VALUES
('必須単語2800', '必須単語2800', 'NGSL 2800 core vocabulary words', 'NGSL基礎2800語', '#EF4444', true),
('高頻度語', '高頻度語', 'High frequency words (top 1000)', '高頻度語彙（上位1000語）', '#F59E0B', true),
('学術語彙', '学術語彙', 'Academic vocabulary', '学術的語彙', '#8B5CF6', true),
('日常会話', '日常会話', 'Common conversational words', '日常会話で使用する語彙', '#10B981', true);

-- Comments for documentation
COMMENT ON TABLE vocabulary IS 'Main vocabulary words with definitions and classifications';
COMMENT ON TABLE vocabulary_meanings IS 'Additional meanings for words with multiple definitions';
COMMENT ON TABLE vocabulary_tags IS 'Flexible tagging system for vocabulary classification';
COMMENT ON TABLE vocabulary_word_tags IS 'Many-to-many relationship between words and tags';
COMMENT ON COLUMN vocabulary.frequency_rank IS 'COCA frequency ranking (1 = most frequent)';
COMMENT ON COLUMN vocabulary.syllable_count IS 'Number of syllables for pronunciation difficulty';
COMMENT ON COLUMN vocabulary.word_length IS 'Character length automatically calculated';
COMMENT ON COLUMN vocabulary.metadata IS 'Additional flexible metadata stored as JSONB';
COMMENT ON COLUMN vocabulary_tags.is_system IS 'System tags cannot be deleted by users';