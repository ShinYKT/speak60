-- Create the "必須単語2800" tag for NGSL words
INSERT INTO vocabulary_tags (name, name_ja, color, description)
VALUES (
  'NGSL 2800',
  '必須単語2800', 
  '#10B981',  -- Green color
  'New General Service List top 2800 essential English words'
)
ON CONFLICT (name) DO NOTHING;

-- Verify the tag was created
SELECT * FROM vocabulary_tags WHERE name = 'NGSL 2800';