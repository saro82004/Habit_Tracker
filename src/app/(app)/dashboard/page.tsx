import { loadUserProductivityData } from '@/lib/data-loader';
import { getPastDateRange } from '@/lib/date-utils';
import { calculateDailyPerformance } from '@/lib/scoring';
import { DashboardClient } from '@/components/dashboard/dashboard-client';

export default async function DashboardPage() {
  const {
    profile,
    goals,
    settings,
    todayStr,
    currentTimeHHMM,
    habits,
    completions,
    learningSessions,
    exerciseSessions,
    dailyActivities,
  } = await loadUserProductivityData(14);

  const past7Dates = getPastDateRange(todayStr, 7).slice(0, 6);
  const recentActiveDaysCount = past7Dates.filter((date) => {
    const hasHabit = completions.some((c) => c.completed_date === date);
    const hasLearning = learningSessions.some((s) => s.session_date === date);
    const hasExercise = exerciseSessions.some((s) => s.session_date === date);
    return hasHabit || hasLearning || hasExercise;
  }).length;

  const performance = calculateDailyPerformance({
    date: todayStr,
    todayStr,
    currentTimeHHMM,
    habits,
    completions,
    learningSessions,
    exerciseSessions,
    dailyActivities,
    goals,
    recentActiveDaysCount,
  });

  return (
    <DashboardClient
      profile={profile}
      todayStr={todayStr}
      timeFormat={settings.time_format}
      habits={habits}
      completions={completions}
      goals={goals}
      performance={performance}
    />
  );
}
