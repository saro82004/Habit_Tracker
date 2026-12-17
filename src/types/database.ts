export type HabitCategory =
  | 'Learning'
  | 'Exercise'
  | 'Reading'
  | 'Meditation'
  | 'Health'
  | 'Sleep'
  | 'Personal Development'
  | 'Work / Productivity'
  | 'Custom Habits';

export type HabitPriority = 'low' | 'medium' | 'high' | 'critical';
export type ScheduleType = 'daily' | 'weekly' | 'custom';
export type ExerciseIntensity = 'low' | 'moderate' | 'high' | 'vigorous';
export type ActivityStatus = 'planned' | 'in_progress' | 'completed' | 'missed';
export type PerformanceCategory = 'Excellent' | 'Good' | 'Average' | 'Poor';
export type ReminderType = 'habit' | 'learning' | 'exercise' | 'daily_summary' | 'custom';
export type TimeFormat = '12h' | '24h';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  username: string | null;
  avatar_url: string | null;
  bio: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface Habit {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: HabitCategory;
  priority: HabitPriority;
  schedule_type: ScheduleType;
  scheduled_days: number[];
  start_time: string | null;
  end_time: string | null;
  target_duration_minutes: number;
  is_active: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface HabitCompletion {
  id: string;
  user_id: string;
  habit_id: string;
  completed_date: string;
  duration_minutes: number | null;
  notes: string;
  completed_at: string;
  created_at: string;
  updated_at: string;
}

export interface LearningSession {
  id: string;
  user_id: string;
  subject: string;
  topic: string;
  session_date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  notes: string;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExerciseSession {
  id: string;
  user_id: string;
  exercise_type: string;
  intensity: ExerciseIntensity;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  duration_minutes: number;
  calories_burned: number | null;
  notes: string;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyActivity {
  id: string;
  user_id: string;
  title: string;
  category: HabitCategory;
  activity_date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  notes: string;
  status: ActivityStatus;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScoreBreakdown {
  habitScore: number;
  habitMax: number;
  learningScore: number;
  learningMax: number;
  exerciseScore: number;
  exerciseMax: number;
  readingDevScore: number;
  readingDevMax: number;
  consistencyScore: number;
  consistencyMax: number;
  explanations: string[];
}

export interface DailySummary {
  id: string;
  user_id: string;
  summary_date: string;
  total_habits: number;
  completed_habits: number;
  pending_habits: number;
  missed_habits: number;
  learning_minutes: number;
  exercise_minutes: number;
  reading_minutes: number;
  productive_minutes: number;
  performance_score: number;
  performance_category: PerformanceCategory;
  score_breakdown: ScoreBreakdown;
  suggestions: string[];
  created_at: string;
  updated_at: string;
}

export interface UserGoals {
  id: string;
  user_id: string;
  daily_learning_target_minutes: number;
  daily_exercise_target_minutes: number;
  daily_reading_target_minutes: number;
  daily_sleep_target_hours: number;
  weight_habit_completion: number;
  weight_learning_target: number;
  weight_exercise_target: number;
  weight_reading_dev: number;
  weight_consistency: number;
  created_at: string;
  updated_at: string;
}

export interface NotificationRule {
  id: string;
  user_id: string;
  habit_id: string | null;
  title: string;
  message: string;
  reminder_type: ReminderType;
  reminder_time: string;
  is_enabled: boolean;
  days_of_week: number[];
  last_triggered_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  time_format: TimeFormat;
  theme: ThemeMode;
  week_starts_on: 0 | 1 | 6;
  browser_notifications_enabled: boolean;
  daily_summary_reminder_enabled: boolean;
  daily_summary_reminder_time: string;
  created_at: string;
  updated_at: string;
}
