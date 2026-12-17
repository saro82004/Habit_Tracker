import { loadUserProductivityData } from '@/lib/data-loader';
import { AnalyticsClient } from '@/components/analytics/analytics-client';

export default async function AnalyticsPage() {
  const {
    todayStr,
    currentTimeHHMM,
    habits,
    completions,
    learningSessions,
    exerciseSessions,
    dailyActivities,
    goals,
  } = await loadUserProductivityData(30);

  return (
    <AnalyticsClient
      todayStr={todayStr}
      currentTimeHHMM={currentTimeHHMM}
      habits={habits}
      completions={completions}
      learningSessions={learningSessions}
      exerciseSessions={exerciseSessions}
      dailyActivities={dailyActivities}
      goals={goals}
    />
  );
}
