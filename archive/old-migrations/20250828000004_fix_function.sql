-- Fix ambiguous column reference in get_or_create_user_progress function

CREATE OR REPLACE FUNCTION get_or_create_user_progress(p_user_id VARCHAR)
RETURNS TABLE (
  user_id VARCHAR,
  current_day INTEGER,
  start_date DATE,
  completed_days INTEGER[],
  streak_count INTEGER,
  total_phrases_completed INTEGER,
  current_streak INTEGER,
  total_days INTEGER,
  stamps INTEGER[],
  last_attempt_date DATE
) AS $$
BEGIN
  -- Insert default progress if not exists
  INSERT INTO user_progress (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Return progress data with explicit table alias
  RETURN QUERY
  SELECT 
    up.user_id,
    up.current_day,
    up.start_date,
    up.completed_days,
    up.streak_count,
    up.total_phrases_completed,
    up.current_streak,
    up.total_days,
    up.stamps,
    up.last_attempt_date
  FROM user_progress up
  WHERE up.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

SELECT 'Function fixed successfully' as status;