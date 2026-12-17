import { loadUserProductivityData } from '@/lib/data-loader';
import { HabitsClient } from '@/components/habits/habits-client';

export default async function HabitsPage() {
  const { habits, completions, todayStr, settings } = await loadUserProductivityData(7);

  return (
    <HabitsClient
      habits={habits}
      completions={completions}
      todayStr={todayStr}
      timeFormat={settings.time_format}
    />
  );
}
