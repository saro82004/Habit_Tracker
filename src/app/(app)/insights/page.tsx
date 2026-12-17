import { loadUserProductivityData } from '@/lib/data-loader';
import { getPastDateRange } from '@/lib/date-utils';
import { generateRuleBasedInsights } from '@/lib/insights';
import { calculateDailyPerformance } from '@/lib/scoring';
import { InsightsClient } from '@/components/insights/insights-client';

export default async function InsightsPage() {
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

  const last30Dates = getPastDateRange(todayStr, 30);
  const dailyScoresLast30Days = last30Dates.map((date) => ({
    date,
    score: calculateDailyPerformance({
      date,
      todayStr,
      currentTimeHHMM,
      habits,
      completions,
      learningSessions,
      exerciseSessions,
      dailyActivities,
      goals,
    }).performanceScore,
  }));

  const initialReport = generateRuleBasedInsights({
    todayStr,
    habits,
    completions,
    learningSessions,
    exerciseSessions,
    goals,
    dailyScoresLast30Days,
  });

  return <InsightsClient initialReport={initialReport} />;
}
