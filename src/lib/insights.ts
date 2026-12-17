import type {
  DailySummary,
  ExerciseSession,
  Habit,
  HabitCompletion,
  LearningSession,
  UserGoals,
} from '@/types/database';
import { formatMinutes, getPastDateRange, isHabitScheduledOnDate } from './date-utils';

export interface ProductivityInsightsReport {
  source: 'ai' | 'rule-based';
  generatedAt: string;
  weeklySummary: string;
  monthlySummary: string;
  learningConsistency: string;
  exerciseConsistency: string;
  missedHabitsAnalysis: string[];
  productivitySuggestions: string[];
  tomorrowRecommendations: string[];
  metrics: {
    weeklyAverageScore: number;
    monthlyAverageScore: number;
    learningTargetDaysHit: number;
    exerciseTargetDaysHit: number;
    totalLearningMinutes7d: number;
    totalExerciseMinutes7d: number;
    mostMissedHabits: { title: string; missedCount: number }[];
  };
}

export function generateRuleBasedInsights(params: {
  todayStr: string;
  habits: Habit[];
  completions: HabitCompletion[];
  learningSessions: LearningSession[];
  exerciseSessions: ExerciseSession[];
  goals: UserGoals;
  dailyScoresLast30Days: { date: string; score: number }[];
}): ProductivityInsightsReport {
  const {
    todayStr,
    habits,
    completions,
    learningSessions,
    exerciseSessions,
    goals,
    dailyScoresLast30Days,
  } = params;

  const last7Dates = getPastDateRange(todayStr, 7);
  const last7Set = new Set(last7Dates);

  // Learning consistency (7 days)
  const learningByDay = new Map<string, number>();
  for (const s of learningSessions) {
    if (last7Set.has(s.session_date)) {
      learningByDay.set(s.session_date, (learningByDay.get(s.session_date) ?? 0) + s.duration_minutes);
    }
  }
  const learningTargetDaysHit = last7Dates.filter(
    (d) => (learningByDay.get(d) ?? 0) >= goals.daily_learning_target_minutes
  ).length;
  const totalLearningMinutes7d = Array.from(learningByDay.values()).reduce((a, b) => a + b, 0);

  // Exercise consistency (7 days)
  const exerciseByDay = new Map<string, number>();
  for (const s of exerciseSessions) {
    if (last7Set.has(s.session_date)) {
      exerciseByDay.set(s.session_date, (exerciseByDay.get(s.session_date) ?? 0) + s.duration_minutes);
    }
  }
  const exerciseTargetDaysHit = last7Dates.filter(
    (d) => (exerciseByDay.get(d) ?? 0) >= goals.daily_exercise_target_minutes
  ).length;
  const totalExerciseMinutes7d = Array.from(exerciseByDay.values()).reduce((a, b) => a + b, 0);

  // Missed habits over last 7 completed days (excluding today)
  const past6Dates = last7Dates.slice(0, 6);
  const missedCountByHabit = new Map<string, { title: string; missedCount: number }>();

  for (const date of past6Dates) {
    const dayCompleted = new Set(
      completions.filter((c) => c.completed_date === date).map((c) => c.habit_id)
    );
    for (const habit of habits) {
      if (isHabitScheduledOnDate(habit, date) && !dayCompleted.has(habit.id)) {
        const current = missedCountByHabit.get(habit.id) ?? { title: habit.title, missedCount: 0 };
        current.missedCount += 1;
        missedCountByHabit.set(habit.id, current);
      }
    }
  }

  const mostMissedHabits = Array.from(missedCountByHabit.values())
    .sort((a, b) => b.missedCount - a.missedCount)
    .slice(0, 3);

  const scores7d = dailyScoresLast30Days.filter((s) => last7Set.has(s.date));
  const weeklyAverageScore =
    scores7d.length > 0
      ? Math.round(scores7d.reduce((sum, s) => sum + s.score, 0) / scores7d.length)
      : 0;
  const monthlyAverageScore =
    dailyScoresLast30Days.length > 0
      ? Math.round(
          dailyScoresLast30Days.reduce((sum, s) => sum + s.score, 0) / dailyScoresLast30Days.length
        )
      : 0;

  const weeklySummary =
    scores7d.length === 0
      ? 'Start logging habits and sessions today to build your 7-day performance baseline.'
      : `Your 7-day average performance score is ${weeklyAverageScore}/100. You logged ${formatMinutes(totalLearningMinutes7d)} of learning and ${formatMinutes(totalExerciseMinutes7d)} of exercise this week.`;

  const monthlySummary =
    dailyScoresLast30Days.length === 0
      ? 'No 30-day history recorded yet.'
      : `Across the last 30 days, your average score is ${monthlyAverageScore}/100. ${
          weeklyAverageScore >= monthlyAverageScore
            ? 'Your recent week is trending above your 30-day average — great momentum!'
            : 'Your recent week dipped slightly below your 30-day average. Focus on core daily anchors.'
        }`;

  const learningConsistency =
    goals.daily_learning_target_minutes === 0
      ? 'Daily learning target is set to 0 minutes.'
      : `You completed your learning target (${formatMinutes(goals.daily_learning_target_minutes)}) on ${learningTargetDaysHit} out of 7 days this week (${formatMinutes(totalLearningMinutes7d)} total). ${
          learningTargetDaysHit >= 5
            ? 'Your consistency is strong — keep protecting your dedicated study block.'
            : 'Try scheduling a fixed daily learning block to raise your weekly consistency.'
        }`;

  const exerciseConsistency =
    goals.daily_exercise_target_minutes === 0
      ? 'Daily exercise target is set to 0 minutes.'
      : `You hit your exercise target (${formatMinutes(goals.daily_exercise_target_minutes)}) on ${exerciseTargetDaysHit} out of 7 days this week (${formatMinutes(totalExerciseMinutes7d)} total). ${
          exerciseTargetDaysHit >= 4
            ? 'Great physical consistency!'
            : 'Even a brisk 20-minute walk on busy days keeps your momentum alive.'
        }`;

  const missedHabitsAnalysis =
    mostMissedHabits.length > 0
      ? mostMissedHabits.map(
          (m) => `"${m.title}" was missed ${m.missedCount} time(s) in the past 6 days.`
        )
      : ['No missed habits detected in your recent schedule — excellent adherence!'];

  const productivitySuggestions: string[] = [];
  if (mostMissedHabits.length > 0) {
    productivitySuggestions.push(
      `Pair "${mostMissedHabits[0].title}" with an existing morning or evening anchor habit to reduce friction.`
    );
  }
  if (learningTargetDaysHit < 4) {
    productivitySuggestions.push(
      'Break your daily learning goal into two shorter 30–45 minute sessions if a single block feels hard to sustain.'
    );
  }
  if (exerciseTargetDaysHit < 4) {
    productivitySuggestions.push(
      'Prepare workout gear the night before and log lighter recovery sessions (walking, yoga) on rest days.'
    );
  }
  if (productivitySuggestions.length === 0) {
    productivitySuggestions.push(
      'Your core routines are well-balanced. Consider gradually increasing your learning or reading target by 10–15 minutes.'
    );
  }

  const tomorrowRecommendations: string[] = [
    habits.length > 0
      ? `Prioritize your highest-priority habits early in the day before reactive tasks take over.`
      : 'Create 3–5 foundational daily habits (e.g., Meditation, Exercise, Learning, Reading) to establish your routine.',
    `Aim for at least ${formatMinutes(goals.daily_learning_target_minutes)} of deep learning and ${formatMinutes(goals.daily_exercise_target_minutes)} of movement tomorrow.`,
    'Review your Daily Activities timeline at 9:00 PM to close out any remaining tasks.',
  ];

  return {
    source: 'rule-based',
    generatedAt: new Date().toISOString(),
    weeklySummary,
    monthlySummary,
    learningConsistency,
    exerciseConsistency,
    missedHabitsAnalysis,
    productivitySuggestions,
    tomorrowRecommendations,
    metrics: {
      weeklyAverageScore,
      monthlyAverageScore,
      learningTargetDaysHit,
      exerciseTargetDaysHit,
      totalLearningMinutes7d,
      totalExerciseMinutes7d,
      mostMissedHabits,
    },
  };
}
