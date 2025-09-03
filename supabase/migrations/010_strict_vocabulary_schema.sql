-- Strict relational vocabulary schema
-- Clean slate approach - drop existing and rebuild with proper normalization

-- Drop existing tables
DROP TABLE IF EXISTS vocabulary_word_tags CASCADE;
DROP TABLE IF EXISTS vocabulary_meanings CASCADE; 
DROP TABLE IF EXISTS vocabulary_tags CASCADE;
DROP TABLE IF EXISTS vocabulary CASCADE;
DROP TYPE IF EXISTS vocabulary_category CASCADE;
DROP TYPE IF EXISTS cefr_level CASCADE;
DROP TYPE IF EXISTS vocabulary_source CASCADE;
DROP TYPE IF EXISTS part_of_speech CASCADE;
DROP TYPE IF EXISTS collocation_type CASCADE;
DROP TYPE IF EXISTS family_relation CASCADE;
DROP TYPE IF EXISTS accent_type CASCADE;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- CEFR levels enum
CREATE TYPE cefr_level AS ENUM ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');

-- Primary categories enum
CREATE TYPE vocabulary_category AS ENUM (
  'actions',      -- 動作・行為
  'descriptions', -- 形容・特徴  
  'things',       -- 物・道具
  'people',       -- 人物・職業
  'time_space',   -- 時間・空間
  'emotions',     -- 感情・心理
  'nature',       -- 自然・天候
  'food',         -- 食物・飲料
  'home',         -- 家庭・生活
  'work',         -- 仕事・学習
  'society',      -- 社会・文化
  'basic'         -- 基礎語彙（冠詞、前置詞等）
);

-- Part of speech enum
CREATE TYPE part_of_speech AS ENUM (
  'noun', 'verb', 'adjective', 'adverb', 'pronoun', 
  'preposition', 'conjunction', 'interjection', 
  'determiner', 'auxiliary_verb', 'modal_verb'
);

-- Collocation type enum
CREATE TYPE collocation_type AS ENUM ('phrasal_verb', 'compound', 'pattern');

-- Word family relation type enum
CREATE TYPE family_relation AS ENUM (
  'base_form', 'past_tense', 'past_participle', 'present_participle',
  'third_person', 'plural', 'comparative', 'superlative', 'noun_form', 
  'adjective_form', 'adverb_form'
);

-- Audio accent enum
CREATE TYPE accent_type AS ENUM ('us', 'uk');

-- Main vocabulary table
CREATE TABLE vocabulary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  word VARCHAR(100) NOT NULL UNIQUE,
  word_japanese VARCHAR(200) NOT NULL,
  phonetic VARCHAR(200),
  cefr cefr_level NOT NULL,
  primary_category vocabulary_category NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT vocabulary_word_not_empty CHECK (LENGTH(TRIM(word)) > 0),
  CONSTRAINT vocabulary_japanese_not_empty CHECK (LENGTH(TRIM(word_japanese)) > 0)
);

-- Meanings table (one-to-many with vocabulary)
CREATE TABLE vocabulary_meanings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vocabulary_id UUID NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  part_of_speech part_of_speech NOT NULL,
  definition TEXT NOT NULL,
  definition_japanese TEXT NOT NULL,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT meaning_definition_not_empty CHECK (LENGTH(TRIM(definition)) > 0),
  CONSTRAINT meaning_japanese_not_empty CHECK (LENGTH(TRIM(definition_japanese)) > 0),
  CONSTRAINT meaning_order_positive CHECK (order_index >= 0)
);

-- Examples table (one-to-one with meanings)
CREATE TABLE vocabulary_examples (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meaning_id UUID NOT NULL REFERENCES vocabulary_meanings(id) ON DELETE CASCADE,
  english TEXT NOT NULL,
  japanese TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT example_english_not_empty CHECK (LENGTH(TRIM(english)) > 0),
  CONSTRAINT example_japanese_not_empty CHECK (LENGTH(TRIM(japanese)) > 0),
  
  -- One example per meaning
  UNIQUE(meaning_id)
);

-- Word family table (one-to-many with vocabulary)
CREATE TABLE vocabulary_word_family (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vocabulary_id UUID NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  relation_type family_relation NOT NULL,
  word_form VARCHAR(100) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT family_form_not_empty CHECK (LENGTH(TRIM(word_form)) > 0),
  
  -- One relation type per vocabulary
  UNIQUE(vocabulary_id, relation_type)
);

-- Collocations table (one-to-many with vocabulary)
CREATE TABLE vocabulary_collocations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vocabulary_id UUID NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  type collocation_type NOT NULL,
  value VARCHAR(200) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT collocation_value_not_empty CHECK (LENGTH(TRIM(value)) > 0)
);

-- Audio files table (one-to-many with vocabulary)
CREATE TABLE vocabulary_audio (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vocabulary_id UUID NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  accent accent_type NOT NULL,
  url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- One accent type per vocabulary
  UNIQUE(vocabulary_id, accent)
);

-- Learning notes table (one-to-one with vocabulary)
CREATE TABLE vocabulary_learning_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vocabulary_id UUID NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- One learning note per vocabulary
  UNIQUE(vocabulary_id)
);

-- Tags table
CREATE TABLE vocabulary_tags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  color VARCHAR(7) DEFAULT '#3B82F6',
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT tag_name_not_empty CHECK (LENGTH(TRIM(name)) > 0)
);

-- Many-to-many relationship between vocabulary and tags
CREATE TABLE vocabulary_tag_relations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vocabulary_id UUID NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES vocabulary_tags(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Prevent duplicate tag assignments
  UNIQUE(vocabulary_id, tag_id)
);

-- Indexes for performance
CREATE INDEX idx_vocabulary_word ON vocabulary(word);
CREATE INDEX idx_vocabulary_cefr ON vocabulary(cefr);
CREATE INDEX idx_vocabulary_category ON vocabulary(primary_category);
CREATE INDEX idx_vocabulary_active ON vocabulary(is_active);
CREATE INDEX idx_vocabulary_created_at ON vocabulary(created_at);

CREATE INDEX idx_meanings_vocabulary_id ON vocabulary_meanings(vocabulary_id);
CREATE INDEX idx_meanings_pos ON vocabulary_meanings(part_of_speech);
CREATE INDEX idx_meanings_order ON vocabulary_meanings(vocabulary_id, order_index);

CREATE INDEX idx_examples_meaning_id ON vocabulary_examples(meaning_id);

CREATE INDEX idx_family_vocabulary_id ON vocabulary_word_family(vocabulary_id);
CREATE INDEX idx_family_relation ON vocabulary_word_family(relation_type);

CREATE INDEX idx_collocations_vocabulary_id ON vocabulary_collocations(vocabulary_id);
CREATE INDEX idx_collocations_type ON vocabulary_collocations(type);

CREATE INDEX idx_audio_vocabulary_id ON vocabulary_audio(vocabulary_id);
CREATE INDEX idx_audio_accent ON vocabulary_audio(accent);

CREATE INDEX idx_learning_notes_vocabulary_id ON vocabulary_learning_notes(vocabulary_id);

CREATE INDEX idx_tags_name ON vocabulary_tags(name);
CREATE INDEX idx_tags_system ON vocabulary_tags(is_system);

CREATE INDEX idx_tag_relations_vocabulary ON vocabulary_tag_relations(vocabulary_id);
CREATE INDEX idx_tag_relations_tag ON vocabulary_tag_relations(tag_id);

-- Update timestamp trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for vocabulary table
CREATE TRIGGER vocabulary_updated_at_trigger
  BEFORE UPDATE ON vocabulary
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS)
ALTER TABLE vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_meanings ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_examples ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_word_family ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_collocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_audio ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_learning_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_tag_relations ENABLE ROW LEVEL SECURITY;

-- Admin policies (full access)
CREATE POLICY "Admin full access vocabulary" ON vocabulary FOR ALL USING (true);
CREATE POLICY "Admin full access meanings" ON vocabulary_meanings FOR ALL USING (true);
CREATE POLICY "Admin full access examples" ON vocabulary_examples FOR ALL USING (true);
CREATE POLICY "Admin full access family" ON vocabulary_word_family FOR ALL USING (true);
CREATE POLICY "Admin full access collocations" ON vocabulary_collocations FOR ALL USING (true);
CREATE POLICY "Admin full access audio" ON vocabulary_audio FOR ALL USING (true);
CREATE POLICY "Admin full access learning_notes" ON vocabulary_learning_notes FOR ALL USING (true);
CREATE POLICY "Admin full access tags" ON vocabulary_tags FOR ALL USING (true);
CREATE POLICY "Admin full access relations" ON vocabulary_tag_relations FOR ALL USING (true);

-- Public read policies (only active vocabulary)
CREATE POLICY "Public read vocabulary" ON vocabulary 
  FOR SELECT USING (is_active = true);

CREATE POLICY "Public read meanings" ON vocabulary_meanings 
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM vocabulary v WHERE v.id = vocabulary_meanings.vocabulary_id AND v.is_active = true)
  );

CREATE POLICY "Public read examples" ON vocabulary_examples 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM vocabulary_meanings vm 
      JOIN vocabulary v ON v.id = vm.vocabulary_id 
      WHERE vm.id = vocabulary_examples.meaning_id AND v.is_active = true
    )
  );

CREATE POLICY "Public read family" ON vocabulary_word_family 
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM vocabulary v WHERE v.id = vocabulary_word_family.vocabulary_id AND v.is_active = true)
  );

CREATE POLICY "Public read collocations" ON vocabulary_collocations 
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM vocabulary v WHERE v.id = vocabulary_collocations.vocabulary_id AND v.is_active = true)
  );

CREATE POLICY "Public read audio" ON vocabulary_audio 
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM vocabulary v WHERE v.id = vocabulary_audio.vocabulary_id AND v.is_active = true)
  );

CREATE POLICY "Public read learning_notes" ON vocabulary_learning_notes 
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM vocabulary v WHERE v.id = vocabulary_learning_notes.vocabulary_id AND v.is_active = true)
  );

CREATE POLICY "Public read tags" ON vocabulary_tags FOR SELECT USING (true);

CREATE POLICY "Public read relations" ON vocabulary_tag_relations 
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM vocabulary v WHERE v.id = vocabulary_tag_relations.vocabulary_id AND v.is_active = true)
  );

-- Insert system tag
INSERT INTO vocabulary_tags (name, description, color, is_system) VALUES
('必須単語2800', 'NGSL 2800 essential vocabulary words', '#EF4444', true);

-- Comments for documentation
COMMENT ON TABLE vocabulary IS 'Main vocabulary table with basic word information';
COMMENT ON TABLE vocabulary_meanings IS 'Word meanings with part of speech and definitions';
COMMENT ON TABLE vocabulary_examples IS 'One example sentence per meaning';
COMMENT ON TABLE vocabulary_word_family IS 'Word forms and conjugations';
COMMENT ON TABLE vocabulary_collocations IS 'Common word combinations and patterns';
COMMENT ON TABLE vocabulary_audio IS 'Audio file URLs for different accents';
COMMENT ON TABLE vocabulary_learning_notes IS 'Learning hints and notes for vocabulary study';
COMMENT ON TABLE vocabulary_tags IS 'Tags for vocabulary classification';
COMMENT ON TABLE vocabulary_tag_relations IS 'Many-to-many relationship between words and tags';