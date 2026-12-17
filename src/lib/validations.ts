import { z } from 'zod';
import { HABIT_CATEGORIES } from './constants';

const categoryEnum = z.enum(HABIT_CATEGORIES as [string, ...string[]]);

export const habitSchema = z.object({
  title: z.string().trim().min(1, 'Habit title is required').max(120, 'Title must be 120 characters or less'),
  description: z.string().max(500, 'Description must be 500 characters or less').optional().default(''),
  category: categoryEnum,
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  schedule_type: z.enum(['daily', 'weekly', 'custom']).default('daily'),
  scheduled_days: z.array(z.number().int().min(0).max(6)).min(1, 'Select at least one day'),
  start_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/).nullable().optional(),
  end_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/).nullable().optional(),
  target_duration_minutes: z.coerce.number().int().min(1, 'Duration must be at least 1 minute').max(1440, 'Duration cannot exceed 24 hours'),
  is_active: z.boolean().default(true),
});

export const learningSessionSchema = z.object({
  subject: z.string().trim().min(1, 'Subject is required').max(100),
  topic: z.string().max(150).optional().default(''),
  session_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  start_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/, 'Invalid start time'),
  end_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/, 'Invalid end time'),
  notes: z.string().max(500).optional().default(''),
  idempotency_key: z.string().max(100).optional(),
}).refine((data) => {
  const [sh, sm] = data.start_time.split(':').map(Number);
  const [eh, em] = data.end_time.split(':').map(Number);
  return eh * 60 + em > sh * 60 + sm;
}, {
  message: 'End time must be after start time',
  path: ['end_time'],
});

export const exerciseSessionSchema = z.object({
  exercise_type: z.string().trim().min(1, 'Exercise type is required').max(80),
  intensity: z.enum(['low', 'moderate', 'high', 'vigorous']).default('moderate'),
  session_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  start_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/).nullable().optional(),
  end_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/).nullable().optional(),
  duration_minutes: z.coerce.number().int().min(1, 'Duration must be at least 1 minute').max(1440, 'Duration cannot exceed 24 hours'),
  calories_burned: z.coerce.number().int().min(0).max(10000).nullable().optional(),
  notes: z.string().max(500).optional().default(''),
  idempotency_key: z.string().max(100).optional(),
});

export const dailyActivitySchema = z.object({
  title: z.string().trim().min(1, 'Activity name is required').max(150),
  category: categoryEnum,
  activity_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  start_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/, 'Invalid start time'),
  end_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/, 'Invalid end time'),
  notes: z.string().max(500).optional().default(''),
  status: z.enum(['planned', 'in_progress', 'completed', 'missed']).default('completed'),
  idempotency_key: z.string().max(100).optional(),
}).refine((data) => {
  const [sh, sm] = data.start_time.split(':').map(Number);
  const [eh, em] = data.end_time.split(':').map(Number);
  return eh * 60 + em > sh * 60 + sm;
}, {
  message: 'End time must be after start time',
  path: ['end_time'],
});

export const userGoalsSchema = z.object({
  daily_learning_target_minutes: z.coerce.number().int().min(0).max(1440),
  daily_exercise_target_minutes: z.coerce.number().int().min(0).max(1440),
  daily_reading_target_minutes: z.coerce.number().int().min(0).max(1440),
  daily_sleep_target_hours: z.coerce.number().min(0).max(24),
  weight_habit_completion: z.coerce.number().int().min(0).max(100),
  weight_learning_target: z.coerce.number().int().min(0).max(100),
  weight_exercise_target: z.coerce.number().int().min(0).max(100),
  weight_reading_dev: z.coerce.number().int().min(0).max(100),
  weight_consistency: z.coerce.number().int().min(0).max(100),
}).refine((data) => {
  const sum =
    data.weight_habit_completion +
    data.weight_learning_target +
    data.weight_exercise_target +
    data.weight_reading_dev +
    data.weight_consistency;
  return sum === 100;
}, {
  message: 'Scoring weights must sum to exactly 100%',
  path: ['weight_habit_completion'],
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(1, 'Full name is required').max(100),
  username: z.string().trim().min(2, 'Username must be at least 2 characters').max(50),
  bio: z.string().max(300).optional().default(''),
  timezone: z.string().min(1).max(100),
});

export const userSettingsSchema = z.object({
  time_format: z.enum(['12h', '24h']),
  theme: z.enum(['light', 'dark', 'system']),
  week_starts_on: z.coerce.number().int().refine((v) => v === 0 || v === 1 || v === 6),
  browser_notifications_enabled: z.boolean(),
  daily_summary_reminder_enabled: z.boolean(),
  daily_summary_reminder_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/),
});

export const notificationRuleSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  message: z.string().max(300).optional().default(''),
  reminder_type: z.enum(['habit', 'learning', 'exercise', 'daily_summary', 'custom']),
  reminder_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/),
  is_enabled: z.boolean().default(true),
  days_of_week: z.array(z.number().int().min(0).max(6)).min(1),
  habit_id: z.string().uuid().nullable().optional(),
});
