import { loadUserProductivityData } from '@/lib/data-loader';
import { ActivitiesClient } from '@/components/trackers/activities-client';

export default async function ActivitiesPage() {
  const { dailyActivities, todayStr, settings } = await loadUserProductivityData(30);

  return (
    <ActivitiesClient
      activities={dailyActivities}
      todayStr={todayStr}
      timeFormat={settings.time_format}
    />
  );
}
