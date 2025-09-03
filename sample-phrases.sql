-- Insert sample phrase categories
INSERT INTO phrase_categories (id, name, name_ja, description, sort_order, is_active) VALUES
('cat001', 'daily', '日常会話', 'Basic daily conversation phrases', 1, true),
('cat002', 'greetings', '挨拶', 'Common greetings and polite expressions', 2, true),
('cat003', 'questions', '質問', 'Common questions and responses', 3, true),
('cat004', 'business', 'ビジネス', 'Business and professional phrases', 4, true)
ON CONFLICT (id) DO NOTHING;

-- Insert sample phrases
INSERT INTO phrases (id, day_index, text, jp, hint, audio_url, wpm_target, targets, pitch_series, category_id, difficulty, is_active, created_at) VALUES
('ph001', 1, 'Hello, how are you today?', 'こんにちは、今日はいかがですか？', 'howの/h/音とareの/r/音をしっかりと発音しましょう', '/audio/ph001.opus', 120, ARRAY['/h/', '/r/', 'linking'], ARRAY[150, 160, 155, 140, 145, 150], 'cat002', 'A1', true, NOW()),
('ph002', 2, 'I am fine, thank you very much.', '私は元気です、ありがとうございます。', 'thank youの連結音に注意してください', '/audio/ph002.opus', 115, ARRAY['/θ/', 'linking'], ARRAY[145, 150, 160, 155, 140], 'cat002', 'A1', true, NOW()),
('ph003', 3, 'What time is it right now?', '今何時ですか？', 'whatの/w/音とtimeの/t/音を明確に', '/audio/ph003.opus', 130, ARRAY['/w/', '/t/'], ARRAY[160, 155, 150, 145, 150], 'cat003', 'A1', true, NOW()),
('ph004', 4, 'It is three thirty in the afternoon.', '午後3時30分です。', 'thirtyの/θ/音に注意', '/audio/ph004.opus', 110, ARRAY['/θ/', 'rhythm'], ARRAY[150, 145, 140, 160, 155, 145], 'cat003', 'A2', true, NOW()),
('ph005', 5, 'Where do you live in this city?', 'この街のどこに住んでいますか？', 'whereの/w/音とliveの/l/音', '/audio/ph005.opus', 125, ARRAY['/w/', '/l/'], ARRAY[165, 150, 145, 140, 150, 155], 'cat003', 'A2', true, NOW()),
('ph006', 6, 'I live near the train station.', '駅の近くに住んでいます。', 'nearの/r/音とtrainの/tr/音', '/audio/ph006.opus', 120, ARRAY['/r/', '/tr/'], ARRAY[145, 140, 160, 150, 145], 'cat001', 'A2', true, NOW()),
('ph007', 7, 'Could you please help me with this?', 'これを手伝っていただけませんか？', '丁寧な依頼表現の抑揚', '/audio/ph007.opus', 115, ARRAY['intonation', 'please'], ARRAY[150, 155, 160, 165, 155, 145], 'cat001', 'B1', true, NOW()),
('ph008', 8, 'Of course, I would be happy to help.', 'もちろん、喜んでお手伝いします。', 'of courseの連結とhappyの/h/音', '/audio/ph008.opus', 118, ARRAY['/h/', 'linking'], ARRAY[155, 160, 150, 165, 160, 145], 'cat001', 'B1', true, NOW()),
('ph009', 9, 'Excuse me, where is the nearest restaurant?', 'すみません、一番近いレストランはどこですか？', 'excuse meの/ks/音とnearestの/r/音', '/audio/ph009.opus', 125, ARRAY['/ks/', '/r/'], ARRAY[160, 150, 145, 155, 150, 145], 'cat003', 'A2', true, NOW()),
('ph010', 10, 'Turn left at the second traffic light.', '2番目の信号で左に曲がってください。', 'leftの/l/音とtrafficの/tr/音', '/audio/ph010.opus', 120, ARRAY['/l/', '/tr/'], ARRAY[150, 145, 160, 155, 145, 140], 'cat001', 'A2', true, NOW())
ON CONFLICT (id) DO NOTHING;