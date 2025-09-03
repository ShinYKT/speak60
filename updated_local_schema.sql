

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE TYPE "public"."cefr_level" AS ENUM (
    'A1',
    'A2',
    'B1',
    'B2',
    'C1',
    'C2'
);


ALTER TYPE "public"."cefr_level" OWNER TO "postgres";


CREATE TYPE "public"."vocabulary_category" AS ENUM (
    'basic',
    'actions',
    'emotions',
    'descriptions',
    'time_space',
    'people',
    'things',
    'nature',
    'food',
    'home',
    'work',
    'society'
);


ALTER TYPE "public"."vocabulary_category" OWNER TO "postgres";


CREATE TYPE "public"."vocabulary_source" AS ENUM (
    'manual',
    'generated',
    'imported',
    'oxford'
);


ALTER TYPE "public"."vocabulary_source" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."calculate_word_length"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.word_length = LENGTH(NEW.word);
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."calculate_word_length"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cancel_subscription"("p_user_id" character varying, "p_subscription_id" "uuid", "p_cancel_immediately" boolean DEFAULT false, "p_cancellation_reason" character varying DEFAULT 'user_requested'::character varying) RETURNS TABLE("success" boolean, "message" "text", "canceled_at" timestamp with time zone, "cancel_at_period_end" boolean)
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_subscription subscriptions%ROWTYPE;
  v_canceled_at TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Get subscription
  SELECT * INTO v_subscription
  FROM subscriptions
  WHERE id = p_subscription_id AND user_id = p_user_id;
  
  IF v_subscription.id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Subscription not found', NULL::TIMESTAMP WITH TIME ZONE, FALSE;
    RETURN;
  END IF;
  
  IF v_subscription.status = 'canceled' THEN
    RETURN QUERY SELECT FALSE, 'Subscription already canceled', v_subscription.canceled_at, v_subscription.cancel_at_period_end;
    RETURN;
  END IF;
  
  -- Determine cancellation timing
  IF p_cancel_immediately THEN
    v_canceled_at := NOW();
  ELSE
    v_canceled_at := NULL; -- Will be canceled at period end
  END IF;
  
  -- Update subscription
  UPDATE subscriptions
  SET 
    cancel_at_period_end = NOT p_cancel_immediately,
    canceled_at = v_canceled_at,
    cancellation_reason = p_cancellation_reason,
    immediate_cancellation = p_cancel_immediately,
    status = CASE 
      WHEN p_cancel_immediately THEN 'canceled'
      ELSE status -- Keep current status until period end
    END,
    updated_at = NOW()
  WHERE id = p_subscription_id;
  
  RETURN QUERY SELECT 
    TRUE, 
    CASE 
      WHEN p_cancel_immediately THEN 'Subscription canceled immediately'
      ELSE 'Subscription will be canceled at the end of current period'
    END,
    v_canceled_at,
    NOT p_cancel_immediately;
END;
$$;


ALTER FUNCTION "public"."cancel_subscription"("p_user_id" character varying, "p_subscription_id" "uuid", "p_cancel_immediately" boolean, "p_cancellation_reason" character varying) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."cancel_subscription"("p_user_id" character varying, "p_subscription_id" "uuid", "p_cancel_immediately" boolean, "p_cancellation_reason" character varying) IS 'Cancels subscription with immediate or period-end options';



CREATE OR REPLACE FUNCTION "public"."check_daily_attempt_limit"("p_user_id" character varying, "p_anonymous_id" character varying DEFAULT NULL::character varying, "p_max_attempts" integer DEFAULT 3) RETURNS TABLE("can_attempt" boolean, "attempts_today" integer, "max_attempts" integer, "reset_date" "date")
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_attempts_today INTEGER := 0;
  v_reset_date DATE := CURRENT_DATE;
BEGIN
  -- Count today's attempts for user or anonymous id
  IF p_user_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_attempts_today
    FROM attempts 
    WHERE user_id = p_user_id 
      AND DATE(created_at) = CURRENT_DATE;
  ELSIF p_anonymous_id IS NOT NULL THEN
    -- Check device-based tracking for anonymous users
    SELECT COALESCE(daily_attempt_count, 0) INTO v_attempts_today
    FROM devices 
    WHERE anonymous_id = p_anonymous_id 
      AND daily_attempt_reset_date = CURRENT_DATE;
    
    -- Reset counter if date changed
    IF NOT FOUND THEN
      v_attempts_today := 0;
    END IF;
  END IF;
  
  RETURN QUERY SELECT 
    v_attempts_today < p_max_attempts,
    v_attempts_today,
    p_max_attempts,
    v_reset_date;
END;
$$;


ALTER FUNCTION "public"."check_daily_attempt_limit"("p_user_id" character varying, "p_anonymous_id" character varying, "p_max_attempts" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cleanup_expired_audio_files"() RETURNS TABLE("deleted_count" integer, "failed_count" integer)
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_deleted_count INTEGER := 0;
  v_failed_count INTEGER := 0;
BEGIN
  -- Mark expired files as deleted
  UPDATE audio_files 
  SET is_deleted = TRUE
  WHERE expires_at <= NOW() 
    AND is_deleted = FALSE;
    
  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  
  RETURN QUERY SELECT v_deleted_count, v_failed_count;
END;
$$;


ALTER FUNCTION "public"."cleanup_expired_audio_files"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_billing_record"("p_user_id" character varying, "p_subscription_id" "uuid", "p_stripe_invoice_id" character varying, "p_amount_cents" integer, "p_status" character varying, "p_billing_date" "date", "p_period_start" "date" DEFAULT NULL::"date", "p_period_end" "date" DEFAULT NULL::"date", "p_description" "text" DEFAULT NULL::"text", "p_payment_method_type" character varying DEFAULT NULL::character varying, "p_payment_method_brand" character varying DEFAULT NULL::character varying, "p_payment_method_last4" character varying DEFAULT NULL::character varying, "p_invoice_pdf_url" "text" DEFAULT NULL::"text", "p_invoice_number" character varying DEFAULT NULL::character varying) RETURNS "uuid"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  billing_id UUID;
BEGIN
  INSERT INTO billing_history (
    user_id,
    subscription_id,
    stripe_invoice_id,
    amount_cents,
    status,
    billing_date,
    period_start,
    period_end,
    description,
    payment_method_type,
    payment_method_brand,
    payment_method_last4,
    invoice_pdf_url,
    invoice_number
  ) VALUES (
    p_user_id,
    p_subscription_id,
    p_stripe_invoice_id,
    p_amount_cents,
    p_status,
    p_billing_date,
    p_period_start,
    p_period_end,
    p_description,
    p_payment_method_type,
    p_payment_method_brand,
    p_payment_method_last4,
    p_invoice_pdf_url,
    p_invoice_number
  ) 
  ON CONFLICT (stripe_invoice_id) 
  DO UPDATE SET
    status = EXCLUDED.status,
    amount_cents = EXCLUDED.amount_cents,
    payment_method_type = EXCLUDED.payment_method_type,
    payment_method_brand = EXCLUDED.payment_method_brand,
    payment_method_last4 = EXCLUDED.payment_method_last4,
    invoice_pdf_url = EXCLUDED.invoice_pdf_url,
    updated_at = NOW()
  RETURNING id INTO billing_id;
  
  RETURN billing_id;
END;
$$;


ALTER FUNCTION "public"."create_billing_record"("p_user_id" character varying, "p_subscription_id" "uuid", "p_stripe_invoice_id" character varying, "p_amount_cents" integer, "p_status" character varying, "p_billing_date" "date", "p_period_start" "date", "p_period_end" "date", "p_description" "text", "p_payment_method_type" character varying, "p_payment_method_brand" character varying, "p_payment_method_last4" character varying, "p_invoice_pdf_url" "text", "p_invoice_number" character varying) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."create_billing_record"("p_user_id" character varying, "p_subscription_id" "uuid", "p_stripe_invoice_id" character varying, "p_amount_cents" integer, "p_status" character varying, "p_billing_date" "date", "p_period_start" "date", "p_period_end" "date", "p_description" "text", "p_payment_method_type" character varying, "p_payment_method_brand" character varying, "p_payment_method_last4" character varying, "p_invoice_pdf_url" "text", "p_invoice_number" character varying) IS 'Creates or updates billing record from Stripe webhook data';



CREATE OR REPLACE FUNCTION "public"."get_or_create_user_progress"("p_user_id" character varying) RETURNS TABLE("user_id" character varying, "current_day" integer, "start_date" "date", "completed_days" integer[], "streak_count" integer, "total_phrases_completed" integer, "current_streak" integer, "total_days" integer, "stamps" integer[], "last_attempt_date" "date")
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  -- Insert default progress if not exists
  INSERT INTO user_progress (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Return progress data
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
$$;


ALTER FUNCTION "public"."get_or_create_user_progress"("p_user_id" character varying) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_phrase_by_day"("p_day_index" integer) RETURNS TABLE("id" character varying, "day_index" integer, "text" "text", "japanese" "text", "pronunciation" "text", "tips" "text", "category" character varying, "difficulty" integer, "level" character varying, "theme" character varying, "voice" character varying, "total_attempts" integer, "average_score" numeric, "effectiveness_score" numeric)
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."get_phrase_by_day"("p_day_index" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_phrases_by_category"("p_category" character varying) RETURNS TABLE("id" character varying, "day_index" integer, "text" "text", "japanese" "text", "difficulty" integer, "level" character varying)
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  RETURN QUERY
  SELECT p.id, p.day_index, p.text, p.japanese, p.difficulty, p.level
  FROM phrases p
  WHERE p.category = p_category 
    AND p.is_active = true
  ORDER BY p.day_index;
END;
$$;


ALTER FUNCTION "public"."get_phrases_by_category"("p_category" character varying) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_subscription_details"("p_user_id" character varying) RETURNS TABLE("subscription_id" "uuid", "status" character varying, "current_period_start" timestamp with time zone, "current_period_end" timestamp with time zone, "cancel_at_period_end" boolean, "canceled_at" timestamp with time zone, "cancellation_reason" character varying, "stripe_subscription_id" character varying, "stripe_customer_id" character varying, "days_remaining" integer, "next_billing_date" "date", "total_paid_amount" integer, "successful_payments" integer, "failed_payments" integer)
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id as subscription_id,
    s.status,
    s.current_period_start,
    s.current_period_end,
    COALESCE(s.cancel_at_period_end, FALSE) as cancel_at_period_end,
    s.canceled_at,
    s.cancellation_reason,
    s.stripe_subscription_id,
    s.stripe_customer_id,
    CASE 
      WHEN s.current_period_end IS NOT NULL THEN
        GREATEST(0, EXTRACT(DAYS FROM (s.current_period_end - NOW()))::INTEGER)
      ELSE NULL
    END as days_remaining,
    CASE 
      WHEN s.status = 'active' AND NOT COALESCE(s.cancel_at_period_end, FALSE) THEN
        DATE(s.current_period_end + INTERVAL '1 month')
      ELSE NULL
    END as next_billing_date,
    COALESCE(billing_stats.total_paid, 0) as total_paid_amount,
    COALESCE(billing_stats.successful_count, 0) as successful_payments,
    COALESCE(billing_stats.failed_count, 0) as failed_payments
  FROM subscriptions s
  LEFT JOIN (
    SELECT 
      subscription_id,
      SUM(CASE WHEN status = 'paid' THEN amount_cents ELSE 0 END) as total_paid,
      COUNT(CASE WHEN status = 'paid' THEN 1 END) as successful_count,
      COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_count
    FROM billing_history
    WHERE user_id = p_user_id
    GROUP BY subscription_id
  ) billing_stats ON s.id = billing_stats.subscription_id
  WHERE s.user_id = p_user_id
  ORDER BY s.created_at DESC
  LIMIT 1;
END;
$$;


ALTER FUNCTION "public"."get_subscription_details"("p_user_id" character varying) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_subscription_details"("p_user_id" character varying) IS 'Gets comprehensive subscription details with billing statistics';



CREATE OR REPLACE FUNCTION "public"."get_user_billing_history"("p_user_id" character varying, "p_limit" integer DEFAULT 12) RETURNS TABLE("id" "uuid", "stripe_invoice_id" character varying, "amount_cents" integer, "status" character varying, "billing_date" "date", "period_start" "date", "period_end" "date", "description" "text", "payment_method_type" character varying, "payment_method_brand" character varying, "payment_method_last4" character varying, "invoice_pdf_url" "text", "invoice_number" character varying, "created_at" timestamp with time zone)
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    bh.id,
    bh.stripe_invoice_id,
    bh.amount_cents,
    bh.status,
    bh.billing_date,
    bh.period_start,
    bh.period_end,
    bh.description,
    bh.payment_method_type,
    bh.payment_method_brand,
    bh.payment_method_last4,
    bh.invoice_pdf_url,
    bh.invoice_number,
    bh.created_at
  FROM billing_history bh
  WHERE bh.user_id = p_user_id
  ORDER BY bh.billing_date DESC, bh.created_at DESC
  LIMIT p_limit;
END;
$$;


ALTER FUNCTION "public"."get_user_billing_history"("p_user_id" character varying, "p_limit" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_user_billing_history"("p_user_id" character varying, "p_limit" integer) IS 'Gets paginated billing history for a user';



CREATE OR REPLACE FUNCTION "public"."reactivate_subscription"("p_user_id" character varying, "p_subscription_id" "uuid") RETURNS TABLE("success" boolean, "message" "text")
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_subscription subscriptions%ROWTYPE;
BEGIN
  -- Get subscription
  SELECT * INTO v_subscription
  FROM subscriptions
  WHERE id = p_subscription_id AND user_id = p_user_id;
  
  IF v_subscription.id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Subscription not found';
    RETURN;
  END IF;
  
  IF v_subscription.status != 'active' AND NOT COALESCE(v_subscription.cancel_at_period_end, FALSE) THEN
    RETURN QUERY SELECT FALSE, 'Subscription cannot be reactivated';
    RETURN;
  END IF;
  
  IF v_subscription.current_period_end < NOW() THEN
    RETURN QUERY SELECT FALSE, 'Subscription period has ended';
    RETURN;
  END IF;
  
  -- Reactivate subscription
  UPDATE subscriptions
  SET 
    cancel_at_period_end = FALSE,
    canceled_at = NULL,
    cancellation_reason = NULL,
    immediate_cancellation = FALSE,
    updated_at = NOW()
  WHERE id = p_subscription_id;
  
  RETURN QUERY SELECT TRUE, 'Subscription reactivated successfully';
END;
$$;


ALTER FUNCTION "public"."reactivate_subscription"("p_user_id" character varying, "p_subscription_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."reactivate_subscription"("p_user_id" character varying, "p_subscription_id" "uuid") IS 'Reactivates a canceled subscription before period end';



CREATE OR REPLACE FUNCTION "public"."search_phrases"("p_query" "text") RETURNS TABLE("id" character varying, "day_index" integer, "text" "text", "japanese" "text", "category" character varying, "relevance" real)
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."search_phrases"("p_query" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_word_length"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.word_length = LENGTH(NEW.word);
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."set_word_length"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_billing_history_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_billing_history_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_phrase_statistics"("p_phrase_id" character varying, "p_score" integer, "p_completion_time" numeric, "p_was_skipped" boolean DEFAULT false) RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."update_phrase_statistics"("p_phrase_id" character varying, "p_score" integer, "p_completion_time" numeric, "p_was_skipped" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_subscriptions_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_subscriptions_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."attempts" (
    "id" character varying(50) DEFAULT ((('attempt_'::"text" || (EXTRACT(epoch FROM "now"()))::bigint) || '_'::"text") || "substr"("md5"(("random"())::"text"), 1, 8)) NOT NULL,
    "user_id" character varying(50),
    "phrase_id" character varying(20),
    "score_total" integer,
    "score_words" integer,
    "score_pronunciation" integer,
    "score_intonation" integer,
    "score_pace" integer,
    "duration_ms" integer,
    "audio_file_id" character varying(100),
    "tokens" "jsonb",
    "highlights" "jsonb",
    "raw_stt_result" "jsonb",
    "is_successful" boolean DEFAULT false,
    "was_skipped" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "attempts_score_intonation_check" CHECK ((("score_intonation" >= 0) AND ("score_intonation" <= 20))),
    CONSTRAINT "attempts_score_pace_check" CHECK ((("score_pace" >= 0) AND ("score_pace" <= 10))),
    CONSTRAINT "attempts_score_pronunciation_check" CHECK ((("score_pronunciation" >= 0) AND ("score_pronunciation" <= 30))),
    CONSTRAINT "attempts_score_total_check" CHECK ((("score_total" >= 0) AND ("score_total" <= 100))),
    CONSTRAINT "attempts_score_words_check" CHECK ((("score_words" >= 0) AND ("score_words" <= 40)))
);


ALTER TABLE "public"."attempts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."audio_files" (
    "id" character varying(100) NOT NULL,
    "user_id" character varying(50),
    "anonymous_id" character varying(100),
    "phrase_id" character varying(20),
    "original_name" character varying(255),
    "stored_path" character varying(500),
    "file_size" integer,
    "mime_type" character varying(100),
    "duration_ms" integer,
    "expires_at" timestamp with time zone DEFAULT ("now"() + '24:00:00'::interval),
    "is_deleted" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."audio_files" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."billing_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" character varying(50) NOT NULL,
    "subscription_id" "uuid",
    "stripe_invoice_id" character varying(100),
    "stripe_payment_intent_id" character varying(100),
    "stripe_charge_id" character varying(100),
    "amount_cents" integer NOT NULL,
    "currency" character varying(3) DEFAULT 'JPY'::character varying,
    "description" "text",
    "status" character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    "billing_date" "date" NOT NULL,
    "period_start" "date",
    "period_end" "date",
    "payment_method_type" character varying(50),
    "payment_method_brand" character varying(50),
    "payment_method_last4" character varying(4),
    "invoice_pdf_url" "text",
    "invoice_number" character varying(100),
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "positive_amount" CHECK (("amount_cents" > 0)),
    CONSTRAINT "valid_billing_status" CHECK ((("status")::"text" = ANY ((ARRAY['pending'::character varying, 'paid'::character varying, 'failed'::character varying, 'refunded'::character varying, 'void'::character varying])::"text"[])))
);


ALTER TABLE "public"."billing_history" OWNER TO "postgres";


COMMENT ON TABLE "public"."billing_history" IS 'Tracks all billing events and invoice history for subscriptions';



CREATE TABLE IF NOT EXISTS "public"."devices" (
    "id" character varying(50) DEFAULT ((('device_'::"text" || (EXTRACT(epoch FROM "now"()))::bigint) || '_'::"text") || "substr"("md5"(("random"())::"text"), 1, 8)) NOT NULL,
    "user_id" character varying(50),
    "anonymous_id" character varying(100),
    "fingerprint_id" character varying(100),
    "user_agent" "text",
    "ip_address" "inet",
    "total_attempts" integer DEFAULT 0,
    "last_attempt_date" "date",
    "daily_attempt_count" integer DEFAULT 0,
    "daily_attempt_reset_date" "date" DEFAULT CURRENT_DATE,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."devices" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."phrase_categories" (
    "name" character varying(50) NOT NULL,
    "display_name" character varying(100) NOT NULL,
    "description" "text",
    "color_code" character varying(7),
    "sort_order" integer,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."phrase_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."phrase_statistics" (
    "phrase_id" character varying(20) NOT NULL,
    "total_attempts" integer DEFAULT 0,
    "successful_attempts" integer DEFAULT 0,
    "average_score" numeric(5,2),
    "average_completion_time" numeric(5,2),
    "skip_rate" numeric(3,2),
    "difficulty_rating" numeric(3,2),
    "effectiveness_score" numeric(3,2),
    "last_calculated_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."phrase_statistics" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."phrases" (
    "id" character varying(20) NOT NULL,
    "day_index" integer NOT NULL,
    "text" "text" NOT NULL,
    "japanese" "text" NOT NULL,
    "pronunciation" "text",
    "tips" "text",
    "category" character varying(50) NOT NULL,
    "difficulty" integer NOT NULL,
    "level" character varying(20) NOT NULL,
    "theme" character varying(50),
    "voice" character varying(20) NOT NULL,
    "word_count" integer,
    "estimated_duration" numeric(3,1),
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "phrases_day_index_check" CHECK ((("day_index" >= 1) AND ("day_index" <= 365))),
    CONSTRAINT "phrases_difficulty_check" CHECK ((("difficulty" >= 1) AND ("difficulty" <= 5))),
    CONSTRAINT "phrases_level_check" CHECK ((("level")::"text" = ANY ((ARRAY['beginner'::character varying, 'intermediate'::character varying, 'advanced'::character varying])::"text"[])))
);


ALTER TABLE "public"."phrases" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."subscription_events" (
    "id" integer NOT NULL,
    "stripe_event_id" character varying(100) NOT NULL,
    "event_type" character varying(100) NOT NULL,
    "user_id" character varying(50),
    "customer_id" character varying(100),
    "subscription_id" character varying(100),
    "event_data" "jsonb",
    "processed_at" timestamp with time zone DEFAULT "now"(),
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."subscription_events" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."subscription_events_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."subscription_events_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."subscription_events_id_seq" OWNED BY "public"."subscription_events"."id";



CREATE TABLE IF NOT EXISTS "public"."subscriptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" character varying(50) NOT NULL,
    "stripe_subscription_id" character varying(100) NOT NULL,
    "stripe_customer_id" character varying(100) NOT NULL,
    "stripe_price_id" character varying(100) NOT NULL,
    "status" character varying(50) DEFAULT 'active'::character varying NOT NULL,
    "current_period_start" timestamp with time zone,
    "current_period_end" timestamp with time zone,
    "anonymous_id" character varying(100),
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "cancel_at_period_end" boolean DEFAULT false,
    "canceled_at" timestamp with time zone,
    "cancellation_reason" character varying(100),
    "immediate_cancellation" boolean DEFAULT false,
    CONSTRAINT "valid_subscription_status" CHECK ((("status")::"text" = ANY ((ARRAY['active'::character varying, 'canceled'::character varying, 'past_due'::character varying, 'trialing'::character varying, 'incomplete'::character varying, 'incomplete_expired'::character varying, 'unpaid'::character varying])::"text"[])))
);


ALTER TABLE "public"."subscriptions" OWNER TO "postgres";


COMMENT ON TABLE "public"."subscriptions" IS 'Stores user subscription information synced with Stripe webhooks';



COMMENT ON COLUMN "public"."subscriptions"."stripe_subscription_id" IS 'Unique Stripe subscription identifier';



COMMENT ON COLUMN "public"."subscriptions"."anonymous_id" IS 'Links subscription to anonymous users before registration';



CREATE TABLE IF NOT EXISTS "public"."user_progress" (
    "id" integer NOT NULL,
    "user_id" character varying(50),
    "current_day" integer DEFAULT 1,
    "start_date" "date" DEFAULT CURRENT_DATE,
    "completed_days" integer[] DEFAULT '{}'::integer[],
    "streak_count" integer DEFAULT 0,
    "total_phrases_completed" integer DEFAULT 0,
    "current_streak" integer DEFAULT 0,
    "total_days" integer DEFAULT 0,
    "stamps" integer[] DEFAULT '{}'::integer[],
    "last_attempt_date" "date",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "user_progress_current_day_check" CHECK ((("current_day" >= 1) AND ("current_day" <= 365)))
);


ALTER TABLE "public"."user_progress" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."user_progress_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."user_progress_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."user_progress_id_seq" OWNED BY "public"."user_progress"."id";



CREATE TABLE IF NOT EXISTS "public"."users" (
    "id" character varying(50) DEFAULT ((('user_'::"text" || (EXTRACT(epoch FROM "now"()))::bigint) || '_'::"text") || "substr"("md5"(("random"())::"text"), 1, 8)) NOT NULL,
    "email" character varying(255) NOT NULL,
    "anonymous_id" character varying(100),
    "stripe_customer_id" character varying(100),
    "subscription_status" character varying(50) DEFAULT 'inactive'::character varying,
    "subscription_id" character varying(100),
    "current_period_end" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "last_login_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."users" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."vocabulary" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "word" character varying(100) NOT NULL,
    "phonetic" character varying(200),
    "audio_url" "text",
    "category" "public"."vocabulary_category" NOT NULL,
    "difficulty" "public"."cefr_level" NOT NULL,
    "frequency_rank" integer,
    "syllable_count" integer DEFAULT 1,
    "word_length" integer NOT NULL,
    "source" "public"."vocabulary_source" DEFAULT 'generated'::"public"."vocabulary_source",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "synonyms" "text"[],
    "antonyms" "text"[]
);


ALTER TABLE "public"."vocabulary" OWNER TO "postgres";


COMMENT ON TABLE "public"."vocabulary" IS 'Main vocabulary table - contains word metadata only. All definitions are in vocabulary_meanings table.';



COMMENT ON COLUMN "public"."vocabulary"."frequency_rank" IS 'COCA frequency ranking (1 = most frequent)';



COMMENT ON COLUMN "public"."vocabulary"."syllable_count" IS 'Number of syllables for pronunciation difficulty';



COMMENT ON COLUMN "public"."vocabulary"."word_length" IS 'Character length automatically calculated';



COMMENT ON COLUMN "public"."vocabulary"."metadata" IS 'Additional flexible metadata stored as JSONB';



CREATE TABLE IF NOT EXISTS "public"."vocabulary_meanings" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "vocabulary_id" "uuid",
    "part_of_speech" character varying(50) NOT NULL,
    "definition" "text" NOT NULL,
    "definition_ja" "text",
    "example" "text",
    "example_ja" "text",
    "order_index" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."vocabulary_meanings" OWNER TO "postgres";


COMMENT ON TABLE "public"."vocabulary_meanings" IS 'All word meanings, definitions, examples and translations. Multiple meanings per word supported.';



CREATE TABLE IF NOT EXISTS "public"."vocabulary_tags" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "name" character varying(100) NOT NULL,
    "name_ja" character varying(100) NOT NULL,
    "description" "text",
    "description_ja" "text",
    "color" character varying(7) DEFAULT '#3B82F6'::character varying,
    "is_system" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."vocabulary_tags" OWNER TO "postgres";


COMMENT ON TABLE "public"."vocabulary_tags" IS 'Flexible tagging system for vocabulary classification';



COMMENT ON COLUMN "public"."vocabulary_tags"."is_system" IS 'System tags cannot be deleted by users';



CREATE TABLE IF NOT EXISTS "public"."vocabulary_word_tags" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "vocabulary_id" "uuid",
    "tag_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."vocabulary_word_tags" OWNER TO "postgres";


COMMENT ON TABLE "public"."vocabulary_word_tags" IS 'Many-to-many relationship between words and tags';



ALTER TABLE ONLY "public"."subscription_events" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."subscription_events_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."user_progress" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."user_progress_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."attempts"
    ADD CONSTRAINT "attempts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."audio_files"
    ADD CONSTRAINT "audio_files_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."billing_history"
    ADD CONSTRAINT "billing_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."billing_history"
    ADD CONSTRAINT "billing_history_stripe_invoice_id_key" UNIQUE ("stripe_invoice_id");



ALTER TABLE ONLY "public"."devices"
    ADD CONSTRAINT "devices_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."phrase_categories"
    ADD CONSTRAINT "phrase_categories_pkey" PRIMARY KEY ("name");



ALTER TABLE ONLY "public"."phrase_statistics"
    ADD CONSTRAINT "phrase_statistics_pkey" PRIMARY KEY ("phrase_id");



ALTER TABLE ONLY "public"."phrases"
    ADD CONSTRAINT "phrases_day_index_key" UNIQUE ("day_index");



ALTER TABLE ONLY "public"."phrases"
    ADD CONSTRAINT "phrases_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."subscription_events"
    ADD CONSTRAINT "subscription_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."subscription_events"
    ADD CONSTRAINT "subscription_events_stripe_event_id_key" UNIQUE ("stripe_event_id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_stripe_subscription_id_key" UNIQUE ("stripe_subscription_id");



ALTER TABLE ONLY "public"."user_progress"
    ADD CONSTRAINT "user_progress_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_progress"
    ADD CONSTRAINT "user_progress_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."vocabulary_meanings"
    ADD CONSTRAINT "vocabulary_meanings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."vocabulary"
    ADD CONSTRAINT "vocabulary_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."vocabulary_tags"
    ADD CONSTRAINT "vocabulary_tags_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."vocabulary_tags"
    ADD CONSTRAINT "vocabulary_tags_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."vocabulary"
    ADD CONSTRAINT "vocabulary_word_key" UNIQUE ("word");



ALTER TABLE ONLY "public"."vocabulary_word_tags"
    ADD CONSTRAINT "vocabulary_word_tags_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."vocabulary_word_tags"
    ADD CONSTRAINT "vocabulary_word_tags_vocabulary_id_tag_id_key" UNIQUE ("vocabulary_id", "tag_id");



CREATE INDEX "idx_attempts_created_at" ON "public"."attempts" USING "btree" ("created_at");



CREATE INDEX "idx_attempts_phrase_id" ON "public"."attempts" USING "btree" ("phrase_id");



CREATE INDEX "idx_attempts_score" ON "public"."attempts" USING "btree" ("score_total") WHERE ("score_total" IS NOT NULL);



CREATE INDEX "idx_attempts_user_id" ON "public"."attempts" USING "btree" ("user_id");



CREATE INDEX "idx_audio_files_anonymous_id" ON "public"."audio_files" USING "btree" ("anonymous_id");



CREATE INDEX "idx_audio_files_cleanup" ON "public"."audio_files" USING "btree" ("is_deleted", "expires_at");



CREATE INDEX "idx_audio_files_expires_at" ON "public"."audio_files" USING "btree" ("expires_at");



CREATE INDEX "idx_audio_files_user_id" ON "public"."audio_files" USING "btree" ("user_id");



CREATE INDEX "idx_billing_history_billing_date" ON "public"."billing_history" USING "btree" ("billing_date" DESC);



CREATE INDEX "idx_billing_history_status" ON "public"."billing_history" USING "btree" ("status");



CREATE INDEX "idx_billing_history_stripe_invoice_id" ON "public"."billing_history" USING "btree" ("stripe_invoice_id");



CREATE INDEX "idx_billing_history_subscription_id" ON "public"."billing_history" USING "btree" ("subscription_id");



CREATE INDEX "idx_billing_history_user_id" ON "public"."billing_history" USING "btree" ("user_id");



CREATE INDEX "idx_devices_anonymous_id" ON "public"."devices" USING "btree" ("anonymous_id");



CREATE INDEX "idx_devices_fingerprint" ON "public"."devices" USING "btree" ("fingerprint_id");



CREATE INDEX "idx_devices_user_id" ON "public"."devices" USING "btree" ("user_id");



CREATE INDEX "idx_meanings_order" ON "public"."vocabulary_meanings" USING "btree" ("vocabulary_id", "order_index");



CREATE INDEX "idx_meanings_vocabulary_id" ON "public"."vocabulary_meanings" USING "btree" ("vocabulary_id");



CREATE INDEX "idx_phrases_active" ON "public"."phrases" USING "btree" ("is_active") WHERE ("is_active" = true);



CREATE INDEX "idx_phrases_category" ON "public"."phrases" USING "btree" ("category");



CREATE INDEX "idx_phrases_day_index" ON "public"."phrases" USING "btree" ("day_index");



CREATE INDEX "idx_phrases_difficulty" ON "public"."phrases" USING "btree" ("difficulty");



CREATE INDEX "idx_phrases_level" ON "public"."phrases" USING "btree" ("level");



CREATE INDEX "idx_phrases_voice" ON "public"."phrases" USING "btree" ("voice");



CREATE INDEX "idx_subscription_events_stripe_id" ON "public"."subscription_events" USING "btree" ("stripe_event_id");



CREATE INDEX "idx_subscription_events_type" ON "public"."subscription_events" USING "btree" ("event_type");



CREATE INDEX "idx_subscription_events_user_id" ON "public"."subscription_events" USING "btree" ("user_id");



CREATE INDEX "idx_subscriptions_anonymous_id" ON "public"."subscriptions" USING "btree" ("anonymous_id") WHERE ("anonymous_id" IS NOT NULL);



CREATE INDEX "idx_subscriptions_cancel_at_period_end" ON "public"."subscriptions" USING "btree" ("cancel_at_period_end") WHERE ("cancel_at_period_end" = true);



CREATE INDEX "idx_subscriptions_canceled_at" ON "public"."subscriptions" USING "btree" ("canceled_at") WHERE ("canceled_at" IS NOT NULL);



CREATE INDEX "idx_subscriptions_status" ON "public"."subscriptions" USING "btree" ("status");



CREATE INDEX "idx_subscriptions_stripe_customer_id" ON "public"."subscriptions" USING "btree" ("stripe_customer_id");



CREATE INDEX "idx_subscriptions_stripe_subscription_id" ON "public"."subscriptions" USING "btree" ("stripe_subscription_id");



CREATE INDEX "idx_subscriptions_user_id" ON "public"."subscriptions" USING "btree" ("user_id");



CREATE INDEX "idx_tags_name" ON "public"."vocabulary_tags" USING "btree" ("name");



CREATE INDEX "idx_tags_system" ON "public"."vocabulary_tags" USING "btree" ("is_system");



CREATE INDEX "idx_users_anonymous_id" ON "public"."users" USING "btree" ("anonymous_id");



CREATE INDEX "idx_users_email" ON "public"."users" USING "btree" ("email");



CREATE INDEX "idx_users_stripe_customer" ON "public"."users" USING "btree" ("stripe_customer_id");



CREATE INDEX "idx_vocabulary_active" ON "public"."vocabulary" USING "btree" ("is_active");



CREATE INDEX "idx_vocabulary_category" ON "public"."vocabulary" USING "btree" ("category");



CREATE INDEX "idx_vocabulary_created_at" ON "public"."vocabulary" USING "btree" ("created_at");



CREATE INDEX "idx_vocabulary_difficulty" ON "public"."vocabulary" USING "btree" ("difficulty");



CREATE INDEX "idx_vocabulary_frequency" ON "public"."vocabulary" USING "btree" ("frequency_rank");



CREATE INDEX "idx_vocabulary_meanings_order" ON "public"."vocabulary_meanings" USING "btree" ("vocabulary_id", "order_index");



CREATE INDEX "idx_vocabulary_meanings_vocab_id" ON "public"."vocabulary_meanings" USING "btree" ("vocabulary_id");



CREATE INDEX "idx_vocabulary_metadata" ON "public"."vocabulary" USING "gin" ("metadata");



CREATE INDEX "idx_vocabulary_source" ON "public"."vocabulary" USING "btree" ("source");



CREATE INDEX "idx_vocabulary_word" ON "public"."vocabulary" USING "btree" ("word");



CREATE INDEX "idx_word_tags_tag" ON "public"."vocabulary_word_tags" USING "btree" ("tag_id");



CREATE INDEX "idx_word_tags_vocabulary" ON "public"."vocabulary_word_tags" USING "btree" ("vocabulary_id");



CREATE OR REPLACE TRIGGER "devices_updated_at" BEFORE UPDATE ON "public"."devices" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "phrase_statistics_updated_at" BEFORE UPDATE ON "public"."phrase_statistics" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "phrases_updated_at" BEFORE UPDATE ON "public"."phrases" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "trigger_set_word_length" BEFORE INSERT OR UPDATE ON "public"."vocabulary" FOR EACH ROW EXECUTE FUNCTION "public"."set_word_length"();



CREATE OR REPLACE TRIGGER "trigger_tags_updated_at" BEFORE UPDATE ON "public"."vocabulary_tags" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "trigger_update_billing_history_updated_at" BEFORE UPDATE ON "public"."billing_history" FOR EACH ROW EXECUTE FUNCTION "public"."update_billing_history_updated_at"();



CREATE OR REPLACE TRIGGER "trigger_update_subscriptions_updated_at" BEFORE UPDATE ON "public"."subscriptions" FOR EACH ROW EXECUTE FUNCTION "public"."update_subscriptions_updated_at"();



CREATE OR REPLACE TRIGGER "trigger_vocabulary_updated_at" BEFORE UPDATE ON "public"."vocabulary" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "user_progress_updated_at" BEFORE UPDATE ON "public"."user_progress" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "users_updated_at" BEFORE UPDATE ON "public"."users" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "vocabulary_word_length_trigger" BEFORE INSERT OR UPDATE ON "public"."vocabulary" FOR EACH ROW EXECUTE FUNCTION "public"."calculate_word_length"();



ALTER TABLE ONLY "public"."attempts"
    ADD CONSTRAINT "attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."audio_files"
    ADD CONSTRAINT "audio_files_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."billing_history"
    ADD CONSTRAINT "billing_history_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."billing_history"
    ADD CONSTRAINT "billing_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."devices"
    ADD CONSTRAINT "devices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."phrase_statistics"
    ADD CONSTRAINT "phrase_statistics_phrase_id_fkey" FOREIGN KEY ("phrase_id") REFERENCES "public"."phrases"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."subscription_events"
    ADD CONSTRAINT "subscription_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_progress"
    ADD CONSTRAINT "user_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."vocabulary_meanings"
    ADD CONSTRAINT "vocabulary_meanings_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."vocabulary_word_tags"
    ADD CONSTRAINT "vocabulary_word_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "public"."vocabulary_tags"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."vocabulary_word_tags"
    ADD CONSTRAINT "vocabulary_word_tags_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE CASCADE;



CREATE POLICY "Admin can manage meanings" ON "public"."vocabulary_meanings" USING (true);



CREATE POLICY "Admin can manage tags" ON "public"."vocabulary_tags" USING (true);



CREATE POLICY "Admin can manage vocabulary" ON "public"."vocabulary" USING (true);



CREATE POLICY "Admin can manage word tags" ON "public"."vocabulary_word_tags" USING (true);



CREATE POLICY "Public read access for categories" ON "public"."phrase_categories" FOR SELECT USING (("is_active" = true));



CREATE POLICY "Public read access for phrases" ON "public"."phrases" FOR SELECT USING (("is_active" = true));



CREATE POLICY "Public read meanings" ON "public"."vocabulary_meanings" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."vocabulary" "v"
  WHERE (("v"."id" = "vocabulary_meanings"."vocabulary_id") AND ("v"."is_active" = true)))));



CREATE POLICY "Public read tags" ON "public"."vocabulary_tags" FOR SELECT USING (true);



CREATE POLICY "Public read vocabulary" ON "public"."vocabulary" FOR SELECT USING (("is_active" = true));



CREATE POLICY "Public read word tags" ON "public"."vocabulary_word_tags" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."vocabulary" "v"
  WHERE (("v"."id" = "vocabulary_word_tags"."vocabulary_id") AND ("v"."is_active" = true)))));



CREATE POLICY "Service role full access attempts" ON "public"."attempts" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Service role full access audio_files" ON "public"."audio_files" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Service role full access billing_history" ON "public"."billing_history" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Service role full access categories" ON "public"."phrase_categories" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Service role full access devices" ON "public"."devices" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Service role full access phrase_statistics" ON "public"."phrase_statistics" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Service role full access phrases" ON "public"."phrases" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Service role full access subscription_events" ON "public"."subscription_events" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Service role full access subscriptions" ON "public"."subscriptions" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Service role full access user_progress" ON "public"."user_progress" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Service role full access users" ON "public"."users" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Users can create their own attempts" ON "public"."attempts" FOR INSERT WITH CHECK ((("auth"."jwt"() ->> 'userId'::"text") = ("user_id")::"text"));



CREATE POLICY "Users can create their own audio files" ON "public"."audio_files" FOR INSERT WITH CHECK ((("auth"."jwt"() ->> 'userId'::"text") = ("user_id")::"text"));



CREATE POLICY "Users can see their own attempts" ON "public"."attempts" FOR SELECT USING ((("auth"."jwt"() ->> 'userId'::"text") = ("user_id")::"text"));



CREATE POLICY "Users can see their own audio files" ON "public"."audio_files" FOR SELECT USING ((("auth"."jwt"() ->> 'userId'::"text") = ("user_id")::"text"));



CREATE POLICY "Users can see their own devices" ON "public"."devices" FOR SELECT USING ((("auth"."jwt"() ->> 'userId'::"text") = ("user_id")::"text"));



CREATE POLICY "Users can see their own profile" ON "public"."users" FOR SELECT USING ((("auth"."jwt"() ->> 'userId'::"text") = ("id")::"text"));



CREATE POLICY "Users can see their own progress" ON "public"."user_progress" FOR SELECT USING ((("auth"."jwt"() ->> 'userId'::"text") = ("user_id")::"text"));



CREATE POLICY "Users can update their own devices" ON "public"."devices" USING ((("auth"."jwt"() ->> 'userId'::"text") = ("user_id")::"text"));



CREATE POLICY "Users can update their own profile" ON "public"."users" FOR UPDATE USING ((("auth"."jwt"() ->> 'userId'::"text") = ("id")::"text"));



CREATE POLICY "Users can update their own progress" ON "public"."user_progress" USING ((("auth"."jwt"() ->> 'userId'::"text") = ("user_id")::"text"));



CREATE POLICY "Users can view own billing history" ON "public"."billing_history" FOR SELECT USING (((("auth"."uid"())::character varying)::"text" = ("user_id")::"text"));



CREATE POLICY "Users can view own subscriptions" ON "public"."subscriptions" FOR SELECT USING (((("auth"."uid"())::character varying)::"text" = ("user_id")::"text"));



ALTER TABLE "public"."attempts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."audio_files" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."billing_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."devices" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."phrase_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."phrase_statistics" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."phrases" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."subscription_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."subscriptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_progress" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."users" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."vocabulary" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."vocabulary_meanings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."vocabulary_tags" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."vocabulary_word_tags" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT ALL ON FUNCTION "public"."calculate_word_length"() TO "anon";
GRANT ALL ON FUNCTION "public"."calculate_word_length"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."calculate_word_length"() TO "service_role";



GRANT ALL ON FUNCTION "public"."cancel_subscription"("p_user_id" character varying, "p_subscription_id" "uuid", "p_cancel_immediately" boolean, "p_cancellation_reason" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."cancel_subscription"("p_user_id" character varying, "p_subscription_id" "uuid", "p_cancel_immediately" boolean, "p_cancellation_reason" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."cancel_subscription"("p_user_id" character varying, "p_subscription_id" "uuid", "p_cancel_immediately" boolean, "p_cancellation_reason" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."check_daily_attempt_limit"("p_user_id" character varying, "p_anonymous_id" character varying, "p_max_attempts" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."check_daily_attempt_limit"("p_user_id" character varying, "p_anonymous_id" character varying, "p_max_attempts" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_daily_attempt_limit"("p_user_id" character varying, "p_anonymous_id" character varying, "p_max_attempts" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."cleanup_expired_audio_files"() TO "anon";
GRANT ALL ON FUNCTION "public"."cleanup_expired_audio_files"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."cleanup_expired_audio_files"() TO "service_role";



GRANT ALL ON FUNCTION "public"."create_billing_record"("p_user_id" character varying, "p_subscription_id" "uuid", "p_stripe_invoice_id" character varying, "p_amount_cents" integer, "p_status" character varying, "p_billing_date" "date", "p_period_start" "date", "p_period_end" "date", "p_description" "text", "p_payment_method_type" character varying, "p_payment_method_brand" character varying, "p_payment_method_last4" character varying, "p_invoice_pdf_url" "text", "p_invoice_number" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."create_billing_record"("p_user_id" character varying, "p_subscription_id" "uuid", "p_stripe_invoice_id" character varying, "p_amount_cents" integer, "p_status" character varying, "p_billing_date" "date", "p_period_start" "date", "p_period_end" "date", "p_description" "text", "p_payment_method_type" character varying, "p_payment_method_brand" character varying, "p_payment_method_last4" character varying, "p_invoice_pdf_url" "text", "p_invoice_number" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_billing_record"("p_user_id" character varying, "p_subscription_id" "uuid", "p_stripe_invoice_id" character varying, "p_amount_cents" integer, "p_status" character varying, "p_billing_date" "date", "p_period_start" "date", "p_period_end" "date", "p_description" "text", "p_payment_method_type" character varying, "p_payment_method_brand" character varying, "p_payment_method_last4" character varying, "p_invoice_pdf_url" "text", "p_invoice_number" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_or_create_user_progress"("p_user_id" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."get_or_create_user_progress"("p_user_id" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_or_create_user_progress"("p_user_id" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_phrase_by_day"("p_day_index" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_phrase_by_day"("p_day_index" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_phrase_by_day"("p_day_index" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_phrases_by_category"("p_category" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."get_phrases_by_category"("p_category" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_phrases_by_category"("p_category" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_subscription_details"("p_user_id" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."get_subscription_details"("p_user_id" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_subscription_details"("p_user_id" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_billing_history"("p_user_id" character varying, "p_limit" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_billing_history"("p_user_id" character varying, "p_limit" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_billing_history"("p_user_id" character varying, "p_limit" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."reactivate_subscription"("p_user_id" character varying, "p_subscription_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."reactivate_subscription"("p_user_id" character varying, "p_subscription_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."reactivate_subscription"("p_user_id" character varying, "p_subscription_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."search_phrases"("p_query" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."search_phrases"("p_query" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."search_phrases"("p_query" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."set_word_length"() TO "anon";
GRANT ALL ON FUNCTION "public"."set_word_length"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_word_length"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_billing_history_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_billing_history_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_billing_history_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_phrase_statistics"("p_phrase_id" character varying, "p_score" integer, "p_completion_time" numeric, "p_was_skipped" boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."update_phrase_statistics"("p_phrase_id" character varying, "p_score" integer, "p_completion_time" numeric, "p_was_skipped" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_phrase_statistics"("p_phrase_id" character varying, "p_score" integer, "p_completion_time" numeric, "p_was_skipped" boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."update_subscriptions_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_subscriptions_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_subscriptions_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";



GRANT ALL ON TABLE "public"."attempts" TO "anon";
GRANT ALL ON TABLE "public"."attempts" TO "authenticated";
GRANT ALL ON TABLE "public"."attempts" TO "service_role";



GRANT ALL ON TABLE "public"."audio_files" TO "anon";
GRANT ALL ON TABLE "public"."audio_files" TO "authenticated";
GRANT ALL ON TABLE "public"."audio_files" TO "service_role";



GRANT ALL ON TABLE "public"."billing_history" TO "anon";
GRANT ALL ON TABLE "public"."billing_history" TO "authenticated";
GRANT ALL ON TABLE "public"."billing_history" TO "service_role";



GRANT ALL ON TABLE "public"."devices" TO "anon";
GRANT ALL ON TABLE "public"."devices" TO "authenticated";
GRANT ALL ON TABLE "public"."devices" TO "service_role";



GRANT ALL ON TABLE "public"."phrase_categories" TO "anon";
GRANT ALL ON TABLE "public"."phrase_categories" TO "authenticated";
GRANT ALL ON TABLE "public"."phrase_categories" TO "service_role";



GRANT ALL ON TABLE "public"."phrase_statistics" TO "anon";
GRANT ALL ON TABLE "public"."phrase_statistics" TO "authenticated";
GRANT ALL ON TABLE "public"."phrase_statistics" TO "service_role";



GRANT ALL ON TABLE "public"."phrases" TO "anon";
GRANT ALL ON TABLE "public"."phrases" TO "authenticated";
GRANT ALL ON TABLE "public"."phrases" TO "service_role";



GRANT ALL ON TABLE "public"."subscription_events" TO "anon";
GRANT ALL ON TABLE "public"."subscription_events" TO "authenticated";
GRANT ALL ON TABLE "public"."subscription_events" TO "service_role";



GRANT ALL ON SEQUENCE "public"."subscription_events_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."subscription_events_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."subscription_events_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."subscriptions" TO "anon";
GRANT ALL ON TABLE "public"."subscriptions" TO "authenticated";
GRANT ALL ON TABLE "public"."subscriptions" TO "service_role";



GRANT ALL ON TABLE "public"."user_progress" TO "anon";
GRANT ALL ON TABLE "public"."user_progress" TO "authenticated";
GRANT ALL ON TABLE "public"."user_progress" TO "service_role";



GRANT ALL ON SEQUENCE "public"."user_progress_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."user_progress_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."user_progress_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."users" TO "anon";
GRANT ALL ON TABLE "public"."users" TO "authenticated";
GRANT ALL ON TABLE "public"."users" TO "service_role";



GRANT ALL ON TABLE "public"."vocabulary" TO "anon";
GRANT ALL ON TABLE "public"."vocabulary" TO "authenticated";
GRANT ALL ON TABLE "public"."vocabulary" TO "service_role";



GRANT ALL ON TABLE "public"."vocabulary_meanings" TO "anon";
GRANT ALL ON TABLE "public"."vocabulary_meanings" TO "authenticated";
GRANT ALL ON TABLE "public"."vocabulary_meanings" TO "service_role";



GRANT ALL ON TABLE "public"."vocabulary_tags" TO "anon";
GRANT ALL ON TABLE "public"."vocabulary_tags" TO "authenticated";
GRANT ALL ON TABLE "public"."vocabulary_tags" TO "service_role";



GRANT ALL ON TABLE "public"."vocabulary_word_tags" TO "anon";
GRANT ALL ON TABLE "public"."vocabulary_word_tags" TO "authenticated";
GRANT ALL ON TABLE "public"."vocabulary_word_tags" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";






RESET ALL;
