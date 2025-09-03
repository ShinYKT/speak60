-- Clean up vocabulary schema - remove duplicated fields
-- All meanings, definitions, examples should be in vocabulary_meanings table only

-- Remove duplicated fields from main vocabulary table
ALTER TABLE vocabulary 
DROP COLUMN IF EXISTS definition,
DROP COLUMN IF EXISTS definition_ja,
DROP COLUMN IF EXISTS example,
DROP COLUMN IF EXISTS example_ja,
DROP COLUMN IF EXISTS part_of_speech;

-- Add word_length calculation trigger
CREATE OR REPLACE FUNCTION calculate_word_length()
RETURNS TRIGGER AS $$
BEGIN
  NEW.word_length = LENGTH(NEW.word);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER vocabulary_word_length_trigger
  BEFORE INSERT OR UPDATE ON vocabulary
  FOR EACH ROW
  EXECUTE FUNCTION calculate_word_length();

-- Update vocabulary_meanings table to ensure it has all required fields
ALTER TABLE vocabulary_meanings 
ADD COLUMN IF NOT EXISTS definition_ja TEXT,
ADD COLUMN IF NOT EXISTS example_ja TEXT;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_vocabulary_word ON vocabulary(word);
CREATE INDEX IF NOT EXISTS idx_vocabulary_meanings_vocab_id ON vocabulary_meanings(vocabulary_id);
CREATE INDEX IF NOT EXISTS idx_vocabulary_meanings_order ON vocabulary_meanings(vocabulary_id, order_index);

-- Add comment explaining the clean schema
COMMENT ON TABLE vocabulary IS 'Main vocabulary table - contains word metadata only. All definitions are in vocabulary_meanings table.';
COMMENT ON TABLE vocabulary_meanings IS 'All word meanings, definitions, examples and translations. Multiple meanings per word supported.';