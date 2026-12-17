import { loadUserProductivityData } from '@/lib/data-loader';
import { CalendarClient } from '@/components/calendar/calendar-client';

export default async function CalendarPage() {
  const {
    todayStr,
    currentTimeHHMM,
    habits,
    completions,
    learningSessions,
    exerciseSessions,
    dailyActivities,
    goals,
  } = await loadUserProductivityData(60);

  return (
    <CalendarClient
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
