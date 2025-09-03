-- Vocabulary management system for Speak60
-- Migration: 001_vocabulary_tables.sql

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
  
  -- Additional metadata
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

-- Indexes for performance
CREATE INDEX idx_vocabulary_word ON vocabulary(word);
CREATE INDEX idx_vocabulary_category ON vocabulary(category);
CREATE INDEX idx_vocabulary_difficulty ON vocabulary(difficulty);
CREATE INDEX idx_vocabulary_part_of_speech ON vocabulary(part_of_speech);
CREATE INDEX idx_vocabulary_active ON vocabulary(is_active);
CREATE INDEX idx_vocabulary_source ON vocabulary(source);
CREATE INDEX idx_vocabulary_frequency ON vocabulary(frequency_rank);
CREATE INDEX idx_vocabulary_created_at ON vocabulary(created_at);

CREATE INDEX idx_meanings_vocabulary_id ON vocabulary_meanings(vocabulary_id);
CREATE INDEX idx_meanings_order ON vocabulary_meanings(vocabulary_id, order_index);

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

-- Trigger to update updated_at
CREATE TRIGGER trigger_vocabulary_updated_at
  BEFORE UPDATE ON vocabulary
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS)
ALTER TABLE vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_meanings ENABLE ROW LEVEL SECURITY;

-- Admin can do everything
CREATE POLICY "Admin can manage vocabulary" ON vocabulary
  FOR ALL USING (true);

CREATE POLICY "Admin can manage meanings" ON vocabulary_meanings
  FOR ALL USING (true);

-- Public read access for vocabulary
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

-- Comments for documentation
COMMENT ON TABLE vocabulary IS 'Main vocabulary words with definitions and classifications';
COMMENT ON TABLE vocabulary_meanings IS 'Additional meanings for words with multiple definitions';
COMMENT ON COLUMN vocabulary.frequency_rank IS 'COCA frequency ranking (1 = most frequent)';
COMMENT ON COLUMN vocabulary.syllable_count IS 'Number of syllables for pronunciation difficulty';
COMMENT ON COLUMN vocabulary.word_length IS 'Character length automatically calculated';