import React, { Suspense } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { getAuthenticatedContext } from '@/lib/data-loader';
import type { NotificationRule } from '@/types/database';

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile, settings } = await getAuthenticatedContext();

  const { data: notifications } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('reminder_time', { ascending: true });

  return (
    <AppShell
      profile={profile}
      settings={settings}
      notifications={(notifications ?? []) as NotificationRule[]}
    >
      <Suspense
        fallback={
          <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
            Loading workspace...
          </div>
        }
      >
        {children}
      </Suspense>
    </AppShell>
  );
}

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
          Loading PulseHabit...
        </div>
      }
    >
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
