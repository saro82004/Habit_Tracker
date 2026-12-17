-- ============================================================================
-- Smart Daily Habit Tracker & Personal Productivity Analyzer
-- Supabase PostgreSQL Schema, Indexes, Constraints, Triggers & RLS Policies
-- ============================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- Helper Function: Automatic updated_at timestamp
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  username TEXT,
  avatar_url TEXT,
  bio TEXT DEFAULT '',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_username_lower ON public.profiles(LOWER(username));

-- Helper RPC for username-based sign-in
CREATE OR REPLACE FUNCTION public.get_email_by_username(p_username TEXT)
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email
  FROM public.profiles
  WHERE LOWER(username) = LOWER(trim(p_username))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_email_by_username(TEXT) TO anon, authenticated;

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 2. HABITS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0 AND char_length(title) <= 120),
  description TEXT DEFAULT '',
  category TEXT NOT NULL CHECK (
    category IN (
      'Learning',
      'Exercise',
      'Reading',
      'Meditation',
      'Health',
      'Sleep',
      'Personal Development',
      'Work / Productivity',
      'Custom Habits'
    )
  ),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  schedule_type TEXT NOT NULL DEFAULT 'daily' CHECK (schedule_type IN ('daily', 'weekly', 'custom')),
  -- Days of week: 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  scheduled_days SMALLINT[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,5,6]::SMALLINT[],
  start_time TIME,
  end_time TIME,
  target_duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (target_duration_minutes >= 1 AND target_duration_minutes <= 1440),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_habits_user_active ON public.habits(user_id, is_active) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_habits_user_category ON public.habits(user_id, category);

CREATE TRIGGER set_habits_updated_at
  BEFORE UPDATE ON public.habits
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 3. HABIT COMPLETIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.habit_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  completed_date DATE NOT NULL,
  duration_minutes INTEGER CHECK (duration_minutes IS NULL OR (duration_minutes >= 0 AND duration_minutes <= 1440)),
  notes TEXT DEFAULT '',
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Prevent duplicate completion records for the same habit on the same date
  CONSTRAINT uq_habit_completion_per_day UNIQUE (habit_id, completed_date)
);

CREATE INDEX IF NOT EXISTS idx_habit_completions_user_date ON public.habit_completions(user_id, completed_date);
CREATE INDEX IF NOT EXISTS idx_habit_completions_habit_date ON public.habit_completions(habit_id, completed_date);

CREATE TRIGGER set_habit_completions_updated_at
  BEFORE UPDATE ON public.habit_completions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 4. LEARNING SESSIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.learning_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (char_length(trim(subject)) > 0 AND char_length(subject) <= 100),
  topic TEXT DEFAULT '',
  session_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 1440),
  notes TEXT DEFAULT '',
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_sessions_user_date ON public.learning_sessions(user_id, session_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_sessions_idempotency
  ON public.learning_sessions(user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TRIGGER set_learning_sessions_updated_at
  BEFORE UPDATE ON public.learning_sessions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 5. EXERCISE SESSIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.exercise_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_type TEXT NOT NULL CHECK (char_length(trim(exercise_type)) > 0 AND char_length(exercise_type) <= 80),
  intensity TEXT NOT NULL DEFAULT 'moderate' CHECK (intensity IN ('low', 'moderate', 'high', 'vigorous')),
  session_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 1440),
  calories_burned INTEGER CHECK (calories_burned IS NULL OR (calories_burned >= 0 AND calories_burned <= 10000)),
  notes TEXT DEFAULT '',
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exercise_sessions_user_date ON public.exercise_sessions(user_id, session_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_exercise_sessions_idempotency
  ON public.exercise_sessions(user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TRIGGER set_exercise_sessions_updated_at
  BEFORE UPDATE ON public.exercise_sessions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 6. DAILY ACTIVITIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.daily_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0 AND char_length(title) <= 150),
  category TEXT NOT NULL CHECK (
    category IN (
      'Learning',
      'Exercise',
      'Reading',
      'Meditation',
      'Health',
      'Sleep',
      'Personal Development',
      'Work / Productivity',
      'Custom Habits'
    )
  ),
  activity_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 1440),
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('planned', 'in_progress', 'completed', 'missed')),
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_activities_user_date ON public.daily_activities(user_id, activity_date, start_time);
CREATE UNIQUE INDEX IF NOT EXISTS idx_daily_activities_idempotency
  ON public.daily_activities(user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TRIGGER set_daily_activities_updated_at
  BEFORE UPDATE ON public.daily_activities
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 7. DAILY SUMMARIES (Cached daily performance snapshots)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.daily_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  summary_date DATE NOT NULL,
  total_habits INTEGER NOT NULL DEFAULT 0,
  completed_habits INTEGER NOT NULL DEFAULT 0,
  pending_habits INTEGER NOT NULL DEFAULT 0,
  missed_habits INTEGER NOT NULL DEFAULT 0,
  learning_minutes INTEGER NOT NULL DEFAULT 0,
  exercise_minutes INTEGER NOT NULL DEFAULT 0,
  reading_minutes INTEGER NOT NULL DEFAULT 0,
  productive_minutes INTEGER NOT NULL DEFAULT 0,
  performance_score NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (performance_score >= 0 AND performance_score <= 100),
  performance_category TEXT NOT NULL DEFAULT 'Poor' CHECK (performance_category IN ('Excellent', 'Good', 'Average', 'Poor')),
  score_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  suggestions TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_daily_summary_per_day UNIQUE (user_id, summary_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_summaries_user_date ON public.daily_summaries(user_id, summary_date DESC);

CREATE TRIGGER set_daily_summaries_updated_at
  BEFORE UPDATE ON public.daily_summaries
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 8. USER GOALS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_learning_target_minutes INTEGER NOT NULL DEFAULT 120 CHECK (daily_learning_target_minutes >= 0 AND daily_learning_target_minutes <= 1440),
  daily_exercise_target_minutes INTEGER NOT NULL DEFAULT 45 CHECK (daily_exercise_target_minutes >= 0 AND daily_exercise_target_minutes <= 1440),
  daily_reading_target_minutes INTEGER NOT NULL DEFAULT 20 CHECK (daily_reading_target_minutes >= 0 AND daily_reading_target_minutes <= 1440),
  daily_sleep_target_hours NUMERIC(4,2) NOT NULL DEFAULT 7.5 CHECK (daily_sleep_target_hours >= 0 AND daily_sleep_target_hours <= 24),
  -- Configurable scoring weights (should sum to 100)
  weight_habit_completion INTEGER NOT NULL DEFAULT 40 CHECK (weight_habit_completion >= 0 AND weight_habit_completion <= 100),
  weight_learning_target INTEGER NOT NULL DEFAULT 25 CHECK (weight_learning_target >= 0 AND weight_learning_target <= 100),
  weight_exercise_target INTEGER NOT NULL DEFAULT 20 CHECK (weight_exercise_target >= 0 AND weight_exercise_target <= 100),
  weight_reading_dev INTEGER NOT NULL DEFAULT 10 CHECK (weight_reading_dev >= 0 AND weight_reading_dev <= 100),
  weight_consistency INTEGER NOT NULL DEFAULT 5 CHECK (weight_consistency >= 0 AND weight_consistency <= 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_goals_user UNIQUE (user_id),
  CONSTRAINT chk_weights_sum_100 CHECK (
    weight_habit_completion + weight_learning_target + weight_exercise_target + weight_reading_dev + weight_consistency = 100
  )
);

CREATE TRIGGER set_user_goals_updated_at
  BEFORE UPDATE ON public.user_goals
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 9. NOTIFICATIONS (Reminder rules & schedules)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id UUID REFERENCES public.habits(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0 AND char_length(title) <= 120),
  message TEXT NOT NULL DEFAULT '',
  reminder_type TEXT NOT NULL CHECK (reminder_type IN ('habit', 'learning', 'exercise', 'daily_summary', 'custom')),
  reminder_time TIME NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  days_of_week SMALLINT[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,5,6]::SMALLINT[],
  last_triggered_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_enabled ON public.notifications(user_id, is_enabled);

CREATE TRIGGER set_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 10. USER SETTINGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  time_format TEXT NOT NULL DEFAULT '12h' CHECK (time_format IN ('12h', '24h')),
  theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  week_starts_on SMALLINT NOT NULL DEFAULT 1 CHECK (week_starts_on IN (0, 1, 6)), -- 0=Sun, 1=Mon, 6=Sat
  browser_notifications_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  daily_summary_reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  daily_summary_reminder_time TIME NOT NULL DEFAULT '21:00:00',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_settings_user UNIQUE (user_id)
);

CREATE TRIGGER set_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING ((SELECT auth.uid()) = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING ((SELECT auth.uid()) = id) WITH CHECK ((SELECT auth.uid()) = id);

-- Habits policies
CREATE POLICY "Users can view own habits" ON public.habits
  FOR SELECT USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can insert own habits" ON public.habits
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own habits" ON public.habits
  FOR UPDATE USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own habits" ON public.habits
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- Habit Completions policies
CREATE POLICY "Users can view own habit completions" ON public.habit_completions
  FOR SELECT USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can insert own habit completions" ON public.habit_completions
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own habit completions" ON public.habit_completions
  FOR UPDATE USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own habit completions" ON public.habit_completions
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- Learning Sessions policies
CREATE POLICY "Users can view own learning sessions" ON public.learning_sessions
  FOR SELECT USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can insert own learning sessions" ON public.learning_sessions
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own learning sessions" ON public.learning_sessions
  FOR UPDATE USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own learning sessions" ON public.learning_sessions
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- Exercise Sessions policies
CREATE POLICY "Users can view own exercise sessions" ON public.exercise_sessions
  FOR SELECT USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can insert own exercise sessions" ON public.exercise_sessions
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own exercise sessions" ON public.exercise_sessions
  FOR UPDATE USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own exercise sessions" ON public.exercise_sessions
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- Daily Activities policies
CREATE POLICY "Users can view own daily activities" ON public.daily_activities
  FOR SELECT USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can insert own daily activities" ON public.daily_activities
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own daily activities" ON public.daily_activities
  FOR UPDATE USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own daily activities" ON public.daily_activities
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- Daily Summaries policies
CREATE POLICY "Users can view own daily summaries" ON public.daily_summaries
  FOR SELECT USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can insert own daily summaries" ON public.daily_summaries
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own daily summaries" ON public.daily_summaries
  FOR UPDATE USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own daily summaries" ON public.daily_summaries
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- User Goals policies
CREATE POLICY "Users can view own goals" ON public.user_goals
  FOR SELECT USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can insert own goals" ON public.user_goals
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own goals" ON public.user_goals
  FOR UPDATE USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can insert own notifications" ON public.notifications
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own notifications" ON public.notifications
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- User Settings policies
CREATE POLICY "Users can view own settings" ON public.user_settings
  FOR SELECT USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can insert own settings" ON public.user_settings
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own settings" ON public.user_settings
  FOR UPDATE USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

-- ============================================================================
-- TRIGGER: Auto-provision profile, goals, settings & default reminders on signup
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_username TEXT;
BEGIN
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
  v_username := COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1));

  INSERT INTO public.profiles (id, email, full_name, username)
  VALUES (NEW.id, NEW.email, v_full_name, v_username)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_goals (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.notifications (user_id, title, message, reminder_type, reminder_time, is_enabled)
  VALUES
    (NEW.id, 'Morning Habit Check-in', 'Review your daily habits and start strong!', 'habit', '08:00:00', TRUE),
    (NEW.id, 'Daily Learning Block', 'Time for your focused learning session.', 'learning', '18:00:00', TRUE),
    (NEW.id, 'Exercise & Movement', 'Get your body moving to hit your daily exercise goal.', 'exercise', '17:00:00', TRUE),
    (NEW.id, 'Evening Performance Review', 'Log any remaining activities and check your daily score.', 'daily_summary', '21:00:00', TRUE);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
