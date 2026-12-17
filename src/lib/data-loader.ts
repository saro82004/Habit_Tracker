import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { DEFAULT_SCORING_WEIGHTS } from '@/lib/constants';
import { getCurrentTimeInTimezone, getPastDateRange, getTodayInTimezone } from '@/lib/date-utils';
import type {
  DailyActivity,
  ExerciseSession,
  Habit,
  HabitCompletion,
  LearningSession,
  NotificationRule,
  Profile,
  UserGoals,
  UserSettings,
} from '@/types/database';

export async function getAuthenticatedContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const [{ data: profile }, { data: goals }, { data: settings }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('user_goals').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('user_settings').select('*').eq('user_id', user.id).maybeSingle(),
  ]);

  const resolvedProfile: Profile = profile ?? {
    id: user.id,
    email: user.email ?? '',
    full_name: user.user_metadata?.full_name ?? user.email?.split('@')[0] ?? 'User',
    username: user.user_metadata?.username ?? user.email?.split('@')[0] ?? 'User',
    avatar_url: null,
    bio: '',
    timezone: user.user_metadata?.timezone ?? 'UTC',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const resolvedGoals: UserGoals = goals ?? {
    id: '',
    user_id: user.id,
    daily_learning_target_minutes: 120,
    daily_exercise_target_minutes: 45,
    daily_reading_target_minutes: 20,
    daily_sleep_target_hours: 7.5,
    ...DEFAULT_SCORING_WEIGHTS,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const resolvedSettings: UserSettings = settings ?? {
    id: '',
    user_id: user.id,
    time_format: '12h',
    theme: 'system',
    week_starts_on: 1,
    browser_notifications_enabled: false,
    daily_summary_reminder_enabled: true,
    daily_summary_reminder_time: '21:00:00',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const todayStr = getTodayInTimezone(resolvedProfile.timezone);
  const currentTimeHHMM = getCurrentTimeInTimezone(resolvedProfile.timezone);

  return {
    supabase,
    user,
    profile: resolvedProfile,
    goals: resolvedGoals,
    settings: resolvedSettings,
    todayStr,
    currentTimeHHMM,
  };
}

export async function loadUserProductivityData(daysBack = 30) {
  const ctx = await getAuthenticatedContext();
  const startDate = getPastDateRange(ctx.todayStr, daysBack)[0];

  const [
    { data: habits },
    { data: completions },
    { data: learningSessions },
    { data: exerciseSessions },
    { data: dailyActivities },
    { data: notifications },
  ] = await Promise.all([
    ctx.supabase
      .from('habits')
      .select('*')
      .eq('user_id', ctx.user.id)
      .is('archived_at', null)
      .order('created_at', { ascending: true }),
    ctx.supabase
      .from('habit_completions')
      .select('*')
      .eq('user_id', ctx.user.id)
      .gte('completed_date', startDate)
      .order('completed_date', { ascending: false }),
    ctx.supabase
      .from('learning_sessions')
      .select('*')
      .eq('user_id', ctx.user.id)
      .gte('session_date', startDate)
      .order('session_date', { ascending: false })
      .order('start_time', { ascending: false }),
    ctx.supabase
      .from('exercise_sessions')
      .select('*')
      .eq('user_id', ctx.user.id)
      .gte('session_date', startDate)
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false }),
    ctx.supabase
      .from('daily_activities')
      .select('*')
      .eq('user_id', ctx.user.id)
      .gte('activity_date', startDate)
      .order('activity_date', { ascending: false })
      .order('start_time', { ascending: true }),
    ctx.supabase
      .from('notifications')
      .select('*')
      .eq('user_id', ctx.user.id)
      .order('reminder_time', { ascending: true }),
  ]);

  return {
    ...ctx,
    habits: (habits ?? []) as Habit[],
    completions: (completions ?? []) as HabitCompletion[],
    learningSessions: (learningSessions ?? []) as LearningSession[],
    exerciseSessions: (exerciseSessions ?? []) as ExerciseSession[],
    dailyActivities: (dailyActivities ?? []) as DailyActivity[],
    notifications: (notifications ?? []) as NotificationRule[],
  };
}
