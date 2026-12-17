import type {
  DailyActivity,
  ExerciseSession,
  Habit,
  HabitCompletion,
  LearningSession,
  PerformanceCategory,
  ScoreBreakdown,
  UserGoals,
} from '@/types/database';
import { isHabitInFutureToday, isHabitScheduledOnDate } from './date-utils';

export interface DailyPerformanceResult {
  date: string;
  totalHabits: number;
  completedHabits: number;
  pendingHabits: number;
  missedHabits: number;
  futureHabits: number;
  learningMinutes: number;
  exerciseMinutes: number;
  readingMinutes: number;
  personalDevMinutes: number;
  productiveMinutes: number;
  performanceScore: number;
  performanceCategory: PerformanceCategory;
  breakdown: ScoreBreakdown;
  completedHabitTitles: string[];
  missedHabitTitles: string[];
  suggestions: string[];
}

export function classifyPerformance(score: number): PerformanceCategory {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 50) return 'Average';
  return 'Poor';
}

export function calculateDailyPerformance(params: {
  date: string;
  todayStr: string;
  currentTimeHHMM: string;
  habits: Habit[];
  completions: HabitCompletion[];
  learningSessions: LearningSession[];
  exerciseSessions: ExerciseSession[];
  dailyActivities: DailyActivity[];
  goals: Pick<
    UserGoals,
    | 'daily_learning_target_minutes'
    | 'daily_exercise_target_minutes'
    | 'daily_reading_target_minutes'
    | 'weight_habit_completion'
    | 'weight_learning_target'
    | 'weight_exercise_target'
    | 'weight_reading_dev'
    | 'weight_consistency'
  >;
  recentActiveDaysCount?: number; // out of last 7 days with >=1 completion or session
}): DailyPerformanceResult {
  const {
    date,
    todayStr,
    currentTimeHHMM,
    habits,
    completions,
    learningSessions,
    exerciseSessions,
    dailyActivities,
    goals,
    recentActiveDaysCount = 0,
  } = params;

  const isFutureDay = date > todayStr;
  const scheduledHabits = habits.filter((h) => isHabitScheduledOnDate(h, date));
  const completedSet = new Set(
    completions.filter((c) => c.completed_date === date).map((c) => c.habit_id)
  );

  const completedHabitList = scheduledHabits.filter((h) => completedSet.has(h.id));
  const incompleteHabits = scheduledHabits.filter((h) => !completedSet.has(h.id));

  // Do NOT count future habits as missed!
  const futureHabitList = incompleteHabits.filter((h) =>
    isHabitInFutureToday(h, date, todayStr, currentTimeHHMM)
  );
  const dueIncompleteHabits = incompleteHabits.filter(
    (h) => !isHabitInFutureToday(h, date, todayStr, currentTimeHHMM)
  );

  // On past days, due incomplete habits are missed; on today, they are pending (unless past end_time)
  const isPastDay = date < todayStr;
  const missedHabitList = isPastDay
    ? dueIncompleteHabits
    : date === todayStr
    ? dueIncompleteHabits.filter((h) => h.end_time && h.end_time.slice(0, 5) < currentTimeHHMM)
    : [];

  const pendingHabitList = incompleteHabits.filter((h) => !missedHabitList.includes(h));

  // Aggregate actual recorded durations
  const dayLearningSessions = learningSessions.filter((s) => s.session_date === date);
  const dayExerciseSessions = exerciseSessions.filter((s) => s.session_date === date);
  const dayActivitiesCompleted = dailyActivities.filter(
    (a) => a.activity_date === date && a.status === 'completed'
  );

  const learningFromSessions = dayLearningSessions.reduce((sum, s) => sum + s.duration_minutes, 0);
  const learningFromActivities = dayActivitiesCompleted
    .filter((a) => a.category === 'Learning')
    .reduce((sum, a) => sum + a.duration_minutes, 0);
  const learningFromHabits = completedHabitList
    .filter((h) => h.category === 'Learning')
    .reduce((sum, h) => {
      const comp = completions.find((c) => c.habit_id === h.id && c.completed_date === date);
      return sum + (comp?.duration_minutes ?? h.target_duration_minutes);
    }, 0);
  // Avoid double-counting if user logged both a learning session and a habit; take the greater of session+activity vs habit-only, or sum sessions+activities
  const learningMinutes = Math.max(learningFromSessions + learningFromActivities, learningFromHabits);

  const exerciseFromSessions = dayExerciseSessions.reduce((sum, s) => sum + s.duration_minutes, 0);
  const exerciseFromActivities = dayActivitiesCompleted
    .filter((a) => a.category === 'Exercise')
    .reduce((sum, a) => sum + a.duration_minutes, 0);
  const exerciseFromHabits = completedHabitList
    .filter((h) => h.category === 'Exercise')
    .reduce((sum, h) => {
      const comp = completions.find((c) => c.habit_id === h.id && c.completed_date === date);
      return sum + (comp?.duration_minutes ?? h.target_duration_minutes);
    }, 0);
  const exerciseMinutes = Math.max(exerciseFromSessions + exerciseFromActivities, exerciseFromHabits);

  const readingFromActivities = dayActivitiesCompleted
    .filter((a) => a.category === 'Reading')
    .reduce((sum, a) => sum + a.duration_minutes, 0);
  const readingFromHabits = completedHabitList
    .filter((h) => h.category === 'Reading')
    .reduce((sum, h) => {
      const comp = completions.find((c) => c.habit_id === h.id && c.completed_date === date);
      return sum + (comp?.duration_minutes ?? h.target_duration_minutes);
    }, 0);
  const readingMinutes = Math.max(readingFromActivities, readingFromHabits);

  const personalDevFromActivities = dayActivitiesCompleted
    .filter((a) => a.category === 'Personal Development' || a.category === 'Meditation')
    .reduce((sum, a) => sum + a.duration_minutes, 0);
  const personalDevFromHabits = completedHabitList
    .filter((h) => h.category === 'Personal Development' || h.category === 'Meditation')
    .reduce((sum, h) => {
      const comp = completions.find((c) => c.habit_id === h.id && c.completed_date === date);
      return sum + (comp?.duration_minutes ?? h.target_duration_minutes);
    }, 0);
  const personalDevMinutes = Math.max(personalDevFromActivities, personalDevFromHabits);

  const workFromActivities = dayActivitiesCompleted
    .filter((a) => a.category === 'Work / Productivity')
    .reduce((sum, a) => sum + a.duration_minutes, 0);
  const workFromHabits = completedHabitList
    .filter((h) => h.category === 'Work / Productivity')
    .reduce((sum, h) => {
      const comp = completions.find((c) => c.habit_id === h.id && c.completed_date === date);
      return sum + (comp?.duration_minutes ?? h.target_duration_minutes);
    }, 0);
  const productiveMinutes =
    learningMinutes + exerciseMinutes + readingMinutes + personalDevMinutes + Math.max(workFromActivities, workFromHabits);

  // Scoring calculations
  const habitMax = goals.weight_habit_completion;
  const learningMax = goals.weight_learning_target;
  const exerciseMax = goals.weight_exercise_target;
  const readingDevMax = goals.weight_reading_dev;
  const consistencyMax = goals.weight_consistency;

  let habitScore = 0;
  const dueCount = scheduledHabits.length - futureHabitList.length;
  if (!isFutureDay && dueCount > 0) {
    habitScore = (completedHabitList.length / dueCount) * habitMax;
  } else if (!isFutureDay && scheduledHabits.length > 0 && completedHabitList.length > 0) {
    habitScore = (completedHabitList.length / scheduledHabits.length) * habitMax;
  }

  const learningRatio =
    goals.daily_learning_target_minutes > 0
      ? Math.min(1, learningMinutes / goals.daily_learning_target_minutes)
      : learningMinutes > 0
      ? 1
      : 0;
  const learningScore = learningRatio * learningMax;

  const exerciseRatio =
    goals.daily_exercise_target_minutes > 0
      ? Math.min(1, exerciseMinutes / goals.daily_exercise_target_minutes)
      : exerciseMinutes > 0
      ? 1
      : 0;
  const exerciseScore = exerciseRatio * exerciseMax;

  const readingTarget = Math.max(1, goals.daily_reading_target_minutes);
  const readingDevCombined = readingMinutes + personalDevMinutes;
  const readingDevRatio = Math.min(1, readingDevCombined / readingTarget);
  const readingDevScore = readingDevRatio * readingDevMax;

  // Consistency score: earned if user engages across multiple pillars today or maintains recent streak
  let pillarsActive = 0;
  if (completedHabitList.length > 0) pillarsActive++;
  if (learningMinutes > 0) pillarsActive++;
  if (exerciseMinutes > 0) pillarsActive++;
  if (readingDevCombined > 0) pillarsActive++;

  const pillarFactor = Math.min(1, pillarsActive / 3);
  const streakFactor = Math.min(1, (recentActiveDaysCount + (pillarsActive > 0 ? 1 : 0)) / 5);
  const consistencyScore = (pillarFactor * 0.6 + streakFactor * 0.4) * consistencyMax;

  const totalScore = Math.min(
    100,
    Math.round((habitScore + learningScore + exerciseScore + readingDevScore + consistencyScore) * 10) / 10
  );

  const roundedTotal = Math.round(totalScore);
  const performanceCategory = classifyPerformance(roundedTotal);

  const explanations: string[] = [
    `Habit completion: ${Math.round(habitScore)}/${habitMax} pts (${completedHabitList.length}/${dueCount || scheduledHabits.length} due habits completed${futureHabitList.length > 0 ? `, ${futureHabitList.length} upcoming excluded` : ''}).`,
    `Learning target: ${Math.round(learningScore)}/${learningMax} pts (${learningMinutes}m logged vs ${goals.daily_learning_target_minutes}m target).`,
    `Exercise target: ${Math.round(exerciseScore)}/${exerciseMax} pts (${exerciseMinutes}m logged vs ${goals.daily_exercise_target_minutes}m target).`,
    `Reading & personal dev: ${Math.round(readingDevScore)}/${readingDevMax} pts (${readingDevCombined}m logged vs ${goals.daily_reading_target_minutes}m target).`,
    `Daily consistency: ${Math.round(consistencyScore)}/${consistencyMax} pts (${pillarsActive} active productivity pillars today).`,
  ];

  const suggestions: string[] = [];
  if (dueCount > 0 && completedHabitList.length < dueCount) {
    suggestions.push(`Complete your remaining ${dueCount - completedHabitList.length} scheduled habit(s) to boost your habit score.`);
  }
  if (learningMinutes < goals.daily_learning_target_minutes) {
    const remaining = goals.daily_learning_target_minutes - learningMinutes;
    suggestions.push(`Log ${remaining} more minute(s) of focused learning to hit your daily learning target.`);
  }
  if (exerciseMinutes < goals.daily_exercise_target_minutes) {
    const remaining = goals.daily_exercise_target_minutes - exerciseMinutes;
    suggestions.push(`Add ${remaining} minute(s) of physical activity to reach your exercise goal.`);
  }
  if (readingDevCombined < goals.daily_reading_target_minutes) {
    suggestions.push(`Spend ${goals.daily_reading_target_minutes - readingDevCombined} more minute(s) reading or meditating.`);
  }
  if (suggestions.length === 0) {
    suggestions.push('Outstanding work! Maintain your consistency and protect your sleep schedule.');
  }

  return {
    date,
    totalHabits: scheduledHabits.length,
    completedHabits: completedHabitList.length,
    pendingHabits: pendingHabitList.length,
    missedHabits: missedHabitList.length,
    futureHabits: futureHabitList.length,
    learningMinutes,
    exerciseMinutes,
    readingMinutes,
    personalDevMinutes,
    productiveMinutes,
    performanceScore: roundedTotal,
    performanceCategory,
    breakdown: {
      habitScore: Math.round(habitScore * 10) / 10,
      habitMax,
      learningScore: Math.round(learningScore * 10) / 10,
      learningMax,
      exerciseScore: Math.round(exerciseScore * 10) / 10,
      exerciseMax,
      readingDevScore: Math.round(readingDevScore * 10) / 10,
      readingDevMax,
      consistencyScore: Math.round(consistencyScore * 10) / 10,
      consistencyMax,
      explanations,
    },
    completedHabitTitles: completedHabitList.map((h) => h.title),
    missedHabitTitles: missedHabitList.map((h) => h.title),
    suggestions,
  };
}
