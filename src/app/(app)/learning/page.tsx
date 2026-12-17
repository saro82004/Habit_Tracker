import { loadUserProductivityData } from '@/lib/data-loader';
import { LearningClient } from '@/components/trackers/learning-client';

export default async function LearningPage() {
  const { learningSessions, goals, todayStr, settings } = await loadUserProductivityData(30);

  return (
    <LearningClient
      sessions={learningSessions}
      goals={goals}
      todayStr={todayStr}
      timeFormat={settings.time_format}
    />
  );
}
