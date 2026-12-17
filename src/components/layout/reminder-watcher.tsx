'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type { NotificationRule } from '@/types/database';

interface ReminderWatcherProps {
  rules: NotificationRule[];
  browserNotificationsEnabled: boolean;
  timezone: string;
}

export function ReminderWatcher({
  rules,
  browserNotificationsEnabled,
  timezone,
}: ReminderWatcherProps) {
  const triggeredRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const enabledRules = rules.filter((r) => r.is_enabled);
    if (enabledRules.length === 0) return;

    const checkReminders = () => {
      const now = new Date();
      let currentHHMM = '';
      let todayStr = '';
      let dayOfWeek = now.getDay();

      try {
        currentHHMM = new Intl.DateTimeFormat('en-GB', {
          timeZone: timezone || 'UTC',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(now);
        todayStr = new Intl.DateTimeFormat('en-CA', {
          timeZone: timezone || 'UTC',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(now);
        dayOfWeek = new Date(`${todayStr}T12:00:00`).getDay();
      } catch {
        currentHHMM = now.toTimeString().slice(0, 5);
        todayStr = now.toISOString().slice(0, 10);
      }

      for (const rule of enabledRules) {
        if (!rule.days_of_week.includes(dayOfWeek)) continue;
        const ruleTime = rule.reminder_time.slice(0, 5);
        const key = `${rule.id}_${todayStr}_${ruleTime}`;

        if (ruleTime === currentHHMM && !triggeredRef.current.has(key)) {
          triggeredRef.current.add(key);

          toast.info(rule.title, {
            description: rule.message || 'Scheduled productivity reminder',
            duration: 8000,
          });

          if (
            browserNotificationsEnabled &&
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification(rule.title, {
              body: rule.message || 'Scheduled productivity reminder',
            });
          }
        }
      }
    };

    checkReminders();
    const interval = setInterval(checkReminders, 30000);
    return () => clearInterval(interval);
  }, [rules, browserNotificationsEnabled, timezone]);

  return null;
}
