-- 類義語テーブル
  CREATE TABLE vocabulary_synonyms (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      vocabulary_id UUID NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
      synonym VARCHAR(100) NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(vocabulary_id, synonym)
  );

  -- 対義語テーブル
  CREATE TABLE vocabulary_antonyms (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      vocabulary_id UUID NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
      antonym VARCHAR(100) NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(vocabulary_id, antonym)
  );

  -- インデックス
  CREATE INDEX idx_vocabulary_synonyms_vocabulary_id ON
  vocabulary_synonyms(vocabulary_id);
  CREATE INDEX idx_vocabulary_antonyms_vocabulary_id ON
  vocabulary_antonyms(vocabulary_id);

  -- RLS
  ALTER TABLE vocabulary_synonyms ENABLE ROW LEVEL SECURITY;
  ALTER TABLE vocabulary_antonyms ENABLE ROW LEVEL SECURITY;

  CREATE POLICY "Allow public read access" ON vocabulary_synonyms FOR SELECT USING
  (true);
  CREATE POLICY "Allow public read access" ON vocabulary_antonyms FOR SELECT USING
  (true);
  CREATE POLICY "Allow admin full access" ON vocabulary_synonyms FOR ALL USING
  (auth.jwt() ->> 'role' = 'admin');
  CREATE POLICY "Allow admin full access" ON vocabulary_antonyms FOR ALL USING
  (auth.jwt() ->> 'role' = 'admin');