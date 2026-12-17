import { loadUserProductivityData } from '@/lib/data-loader';
import { SettingsClient } from '@/components/settings/settings-client';

export default async function SettingsPage() {
  const { profile, goals, settings, notifications } = await loadUserProductivityData(7);

  return (
    <SettingsClient
      profile={profile}
      goals={goals}
      settings={settings}
      notifications={notifications}
    />
  );
}
