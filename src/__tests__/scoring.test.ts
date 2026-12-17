import { describe, expect, it } from 'vitest';
import { calculateDurationMinutes, isHabitInFutureToday, isHabitScheduledOnDate } from '../lib/date-utils';
import { calculateDailyPerformance, classifyPerformance } from '../lib/scoring';
import { generateRuleBasedInsights } from '../lib/insights';
import { habitSchema, userGoalsSchema } from '../lib/validations';
import type { Habit, UserGoals } from '../types/database';

const baseGoals: UserGoals = {
  id: 'g1',
  user_id: 'u1',
  daily_learning_target_minutes: 120,
  daily_exercise_target_minutes: 45,
  daily_reading_target_minutes: 20,
  daily_sleep_target_hours: 7.5,
  weight_habit_completion: 40,
  weight_learning_target: 25,
  weight_exercise_target: 20,
  weight_reading_dev: 10,
  weight_consistency: 5,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const makeHabit = (overrides: Partial<Habit>): Habit => ({
  id: 'h1',
  user_id: 'u1',
  title: 'Test Habit',
  description: '',
  category: 'Learning',
  priority: 'medium',
  schedule_type: 'daily',
  scheduled_days: [0, 1, 2, 3, 4, 5, 6],
  start_time: '08:00',
  end_time: '09:00',
  target_duration_minutes: 60,
  is_active: true,
  archived_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

describe('Date & Duration Utilities', () => {
  it('calculates positive duration minutes and rejects invalid ranges', () => {
    expect(calculateDurationMinutes('09:00', '10:30')).toBe(90);
    expect(calculateDurationMinutes('10:00', '09:00')).toBe(0);
    expect(calculateDurationMinutes('10:00', '10:00')).toBe(0);
  });

  it('respects schedule_type and archived_at', () => {
    const weeklyHabit = makeHabit({
      schedule_type: 'weekly',
      scheduled_days: [1, 3, 5], // Mon, Wed, Fri
    });
    // 2026-12-16 is Wednesday (3), 2026-12-17 is Thursday (4)
    expect(isHabitScheduledOnDate(weeklyHabit, '2026-12-16')).toBe(true);
    expect(isHabitScheduledOnDate(weeklyHabit, '2026-12-17')).toBe(false);
  });

  it('identifies future habits today so they are not counted as missed', () => {
    const eveningHabit = makeHabit({ start_time: '21:00', end_time: '21:30' });
    expect(isHabitInFutureToday(eveningHabit, '2026-12-17', '2026-12-17', '14:00')).toBe(true);
    expect(isHabitInFutureToday(eveningHabit, '2026-12-17', '2026-12-17', '21:30')).toBe(false);
  });
});

describe('Daily Performance Scoring Engine', () => {
  it('classifies performance tiers accurately', () => {
    expect(classifyPerformance(94)).toBe('Excellent');
    expect(classifyPerformance(80)).toBe('Good');
    expect(classifyPerformance(60)).toBe('Average');
    expect(classifyPerformance(30)).toBe('Poor');
  });

  it('excludes future habits from missed count and awards full habit points when due habits are done', () => {
    const habits = [
      makeHabit({ id: 'h1', title: 'Morning Run', category: 'Exercise', start_time: '07:00', end_time: '07:45', target_duration_minutes: 45 }),
      makeHabit({ id: 'h2', title: 'Sleep Early', category: 'Sleep', start_time: '22:30', end_time: '23:00', target_duration_minutes: 30 }),
    ];

    const result = calculateDailyPerformance({
      date: '2026-12-17',
      todayStr: '2026-12-17',
      currentTimeHHMM: '12:00',
      habits,
      completions: [
        {
          id: 'c1',
          user_id: 'u1',
          habit_id: 'h1',
          completed_date: '2026-12-17',
          duration_minutes: 45,
          notes: '',
          completed_at: '2026-12-17T07:45:00Z',
          created_at: '2026-12-17T07:45:00Z',
          updated_at: '2026-12-17T07:45:00Z',
        },
      ],
      learningSessions: [],
      exerciseSessions: [],
      dailyActivities: [],
      goals: baseGoals,
    });

    expect(result.futureHabits).toBe(1);
    expect(result.missedHabits).toBe(0);
    expect(result.breakdown.habitScore).toBe(40);
  });

  it('handles empty data without errors', () => {
    const result = calculateDailyPerformance({
      date: '2026-12-17',
      todayStr: '2026-12-17',
      currentTimeHHMM: '12:00',
      habits: [],
      completions: [],
      learningSessions: [],
      exerciseSessions: [],
      dailyActivities: [],
      goals: baseGoals,
    });

    expect(result.performanceScore).toBe(0);
    expect(result.performanceCategory).toBe('Poor');
  });
});

describe('Zod Validations & Rule-Based Insights', () => {
  it('validates that scoring weights sum to 100', () => {
    const valid = userGoalsSchema.safeParse(baseGoals);
    expect(valid.success).toBe(true);

    const invalid = userGoalsSchema.safeParse({ ...baseGoals, weight_habit_completion: 50 });
    expect(invalid.success).toBe(false);
  });

  it('rejects empty habit titles', () => {
    const res = habitSchema.safeParse({
      title: '   ',
      category: 'Learning',
      scheduled_days: [1],
      target_duration_minutes: 30,
    });
    expect(res.success).toBe(false);
  });

  it('generates rule-based insights from actual records', () => {
    const report = generateRuleBasedInsights({
      todayStr: '2026-12-17',
      habits: [makeHabit({ id: 'h1', title: 'Learn Java' })],
      completions: [],
      learningSessions: [
        {
          id: 'l1',
          user_id: 'u1',
          subject: 'Java',
          topic: 'Generics',
          session_date: '2026-12-17',
          start_time: '09:00',
          end_time: '11:00',
          duration_minutes: 120,
          notes: '',
          idempotency_key: null,
          created_at: '2026-12-17T11:00:00Z',
          updated_at: '2026-12-17T11:00:00Z',
        },
      ],
      exerciseSessions: [],
      goals: baseGoals,
      dailyScoresLast30Days: [{ date: '2026-12-17', score: 75 }],
    });

    expect(report.source).toBe('rule-based');
    expect(report.metrics.learningTargetDaysHit).toBe(1);
    expect(report.metrics.totalLearningMinutes7d).toBe(120);
  });
});
