import type { ExerciseIntensity, HabitCategory, HabitPriority, PerformanceCategory } from '@/types/database';

export const HABIT_CATEGORIES: HabitCategory[] = [
  'Learning',
  'Exercise',
  'Reading',
  'Meditation',
  'Health',
  'Sleep',
  'Personal Development',
  'Work / Productivity',
  'Custom Habits',
];

export const CATEGORY_COLORS: Record<HabitCategory, { bg: string; text: string; hex: string }> = {
  Learning: { bg: 'bg-indigo-500/10 dark:bg-indigo-500/20', text: 'text-indigo-600 dark:text-indigo-400', hex: '#6366f1' },
  Exercise: { bg: 'bg-emerald-500/10 dark:bg-emerald-500/20', text: 'text-emerald-600 dark:text-emerald-400', hex: '#10b981' },
  Reading: { bg: 'bg-amber-500/10 dark:bg-amber-500/20', text: 'text-amber-600 dark:text-amber-400', hex: '#f59e0b' },
  Meditation: { bg: 'bg-violet-500/10 dark:bg-violet-500/20', text: 'text-violet-600 dark:text-violet-400', hex: '#8b5cf6' },
  Health: { bg: 'bg-rose-500/10 dark:bg-rose-500/20', text: 'text-rose-600 dark:text-rose-400', hex: '#f43f5e' },
  Sleep: { bg: 'bg-sky-500/10 dark:bg-sky-500/20', text: 'text-sky-600 dark:text-sky-400', hex: '#0ea5e9' },
  'Personal Development': { bg: 'bg-teal-500/10 dark:bg-teal-500/20', text: 'text-teal-600 dark:text-teal-400', hex: '#14b8a6' },
  'Work / Productivity': { bg: 'bg-blue-500/10 dark:bg-blue-500/20', text: 'text-blue-600 dark:text-blue-400', hex: '#3b82f6' },
  'Custom Habits': { bg: 'bg-slate-500/10 dark:bg-slate-500/20', text: 'text-slate-600 dark:text-slate-400', hex: '#64748b' },
};

export const PRIORITY_OPTIONS: { value: HabitPriority; label: string; badgeClass: string }[] = [
  { value: 'low', label: 'Low', badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  { value: 'medium', label: 'Medium', badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  { value: 'high', label: 'High', badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  { value: 'critical', label: 'Critical', badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' },
];

export const EXERCISE_TYPES = [
  'Running',
  'Walking',
  'Gym Workout',
  'Cycling',
  'Yoga',
  'Meditation',
  'Swimming',
  'HIIT',
  'Strength Training',
  'Custom Exercise',
];

export const EXERCISE_INTENSITIES: { value: ExerciseIntensity; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'high', label: 'High' },
  { value: 'vigorous', label: 'Vigorous' },
];

export const LEARNING_SUBJECTS = [
  'Java',
  'Python',
  'TypeScript',
  'React / Next.js',
  'DSA',
  'SQL / Databases',
  'System Design',
  'Cloud / DevOps',
  'Mathematics',
  'Other',
];

export const DAYS_OF_WEEK = [
  { value: 0, short: 'Sun', label: 'Sunday' },
  { value: 1, short: 'Mon', label: 'Monday' },
  { value: 2, short: 'Tue', label: 'Tuesday' },
  { value: 3, short: 'Wed', label: 'Wednesday' },
  { value: 4, short: 'Thu', label: 'Thursday' },
  { value: 5, short: 'Fri', label: 'Friday' },
  { value: 6, short: 'Sat', label: 'Saturday' },
];

export const DEFAULT_SCORING_WEIGHTS = {
  weight_habit_completion: 40,
  weight_learning_target: 25,
  weight_exercise_target: 20,
  weight_reading_dev: 10,
  weight_consistency: 5,
};

export function getPerformanceBadge(category: PerformanceCategory): string {
  switch (category) {
    case 'Excellent':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case 'Good':
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
    case 'Average':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    case 'Poor':
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
  }
}

export const EXAMPLE_HABITS = [
  { title: 'Wake up at 6 AM', category: 'Sleep' as HabitCategory, target_duration_minutes: 15, priority: 'high' as HabitPriority, start_time: '06:00', end_time: '06:15' },
  { title: 'Meditation – 15 minutes', category: 'Meditation' as HabitCategory, target_duration_minutes: 15, priority: 'medium' as HabitPriority, start_time: '06:15', end_time: '06:30' },
  { title: 'Exercise – 45 minutes', category: 'Exercise' as HabitCategory, target_duration_minutes: 45, priority: 'high' as HabitPriority, start_time: '06:45', end_time: '07:30' },
  { title: 'Learn Java – 2 hours', category: 'Learning' as HabitCategory, target_duration_minutes: 120, priority: 'high' as HabitPriority, start_time: '09:00', end_time: '11:00' },
  { title: 'Practice DSA – 1 hour', category: 'Learning' as HabitCategory, target_duration_minutes: 60, priority: 'high' as HabitPriority, start_time: '14:00', end_time: '15:00' },
  { title: 'Read books – 20 minutes', category: 'Reading' as HabitCategory, target_duration_minutes: 20, priority: 'medium' as HabitPriority, start_time: '21:00', end_time: '21:20' },
  { title: 'Drink enough water', category: 'Health' as HabitCategory, target_duration_minutes: 10, priority: 'medium' as HabitPriority, start_time: null, end_time: null },
  { title: 'Sleep before 11 PM', category: 'Sleep' as HabitCategory, target_duration_minutes: 450, priority: 'critical' as HabitPriority, start_time: '22:45', end_time: '23:00' },
];
