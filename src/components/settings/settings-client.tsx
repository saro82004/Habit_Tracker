'use client';

import React, { useState, useTransition } from 'react';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { Bell, Loader2, Plus, Save, Sliders, Trash2, User } from 'lucide-react';
import {
  createNotificationRule,
  deleteNotificationRule,
  toggleNotificationRule,
  updateProfile,
  updateUserGoals,
  updateUserSettings,
} from '@/actions/settings';
import type {
  NotificationRule,
  Profile,
  ReminderType,
  ThemeMode,
  TimeFormat,
  UserGoals,
  UserSettings,
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

interface SettingsClientProps {
  profile: Profile;
  goals: UserGoals;
  settings: UserSettings;
  notifications: NotificationRule[];
}

export function SettingsClient({
  profile,
  goals,
  settings,
  notifications,
}: SettingsClientProps) {
  const { setTheme } = useTheme();
  const [isPending, startTransition] = useTransition();

  // Profile state
  const [fullName, setFullName] = useState(profile.full_name);
  const [username, setUsername] = useState(profile.username ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [timezone, setTimezone] = useState(profile.timezone || 'UTC');

  // Goals & Weights state
  const [learningTarget, setLearningTarget] = useState(goals.daily_learning_target_minutes);
  const [exerciseTarget, setExerciseTarget] = useState(goals.daily_exercise_target_minutes);
  const [readingTarget, setReadingTarget] = useState(goals.daily_reading_target_minutes);
  const [sleepTarget, setSleepTarget] = useState(goals.daily_sleep_target_hours);

  const [wHabit, setWHabit] = useState(goals.weight_habit_completion);
  const [wLearning, setWLearning] = useState(goals.weight_learning_target);
  const [wExercise, setWExercise] = useState(goals.weight_exercise_target);
  const [wReading, setWReading] = useState(goals.weight_reading_dev);
  const [wConsistency, setWConsistency] = useState(goals.weight_consistency);

  const weightsSum =
    Number(wHabit) +
    Number(wLearning) +
    Number(wExercise) +
    Number(wReading) +
    Number(wConsistency);

  // Preferences state
  const [timeFormat, setTimeFormat] = useState<TimeFormat>(settings.time_format);
  const [themeMode, setThemeMode] = useState<ThemeMode>(settings.theme);
  const [weekStartsOn, setWeekStartsOn] = useState<0 | 1 | 6>(settings.week_starts_on);
  const [browserNotifs, setBrowserNotifs] = useState(settings.browser_notifications_enabled);
  const [dailySummaryEnabled, setDailySummaryEnabled] = useState(
    settings.daily_summary_reminder_enabled
  );
  const [dailySummaryTime, setDailySummaryTime] = useState(
    settings.daily_summary_reminder_time.slice(0, 5)
  );

  // New Reminder Rule state
  const [remTitle, setRemTitle] = useState('');
  const [remType, setRemType] = useState<ReminderType>('habit');
  const [remTime, setRemTime] = useState('09:00');
  const [remMessage, setRemMessage] = useState('');

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateProfile({
        full_name: fullName,
        username,
        bio,
        timezone,
      });
      if (res.error) toast.error(res.error);
      else toast.success('Profile updated');
    });
  }

  function handleSaveGoals(e: React.FormEvent) {
    e.preventDefault();
    if (weightsSum !== 100) {
      toast.error(`Scoring weights must sum to 100% (currently ${weightsSum}%).`);
      return;
    }
    startTransition(async () => {
      const res = await updateUserGoals({
        daily_learning_target_minutes: Number(learningTarget),
        daily_exercise_target_minutes: Number(exerciseTarget),
        daily_reading_target_minutes: Number(readingTarget),
        daily_sleep_target_hours: Number(sleepTarget),
        weight_habit_completion: Number(wHabit),
        weight_learning_target: Number(wLearning),
        weight_exercise_target: Number(wExercise),
        weight_reading_dev: Number(wReading),
        weight_consistency: Number(wConsistency),
      });
      if (res.error) toast.error(res.error);
      else toast.success('Targets & scoring weights saved');
    });
  }

  async function handleEnableBrowserNotifications(checked: boolean) {
    if (checked && typeof window !== 'undefined' && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        toast.error('Browser notification permission was denied.');
        setBrowserNotifs(false);
        return;
      }
      new Notification('PulseHabit Notifications Enabled', {
        body: 'You will receive timely habit and study reminders.',
      });
    }
    setBrowserNotifs(checked);
  }

  function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setTheme(themeMode);
    startTransition(async () => {
      const res = await updateUserSettings({
        time_format: timeFormat,
        theme: themeMode,
        week_starts_on: weekStartsOn,
        browser_notifications_enabled: browserNotifs,
        daily_summary_reminder_enabled: dailySummaryEnabled,
        daily_summary_reminder_time: dailySummaryTime,
      });
      if (res.error) toast.error(res.error);
      else toast.success('Preferences saved');
    });
  }

  function handleAddReminder(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createNotificationRule({
        title: remTitle,
        message: remMessage,
        reminder_type: remType,
        reminder_time: remTime,
        is_enabled: true,
        days_of_week: [0, 1, 2, 3, 4, 5, 6],
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success('Reminder created');
        setRemTitle('');
        setRemMessage('');
      }
    });
  }

  function handleToggleReminder(id: string, enabled: boolean) {
    startTransition(async () => {
      const res = await toggleNotificationRule(id, enabled);
      if (res.error) toast.error(res.error);
      else toast.success(enabled ? 'Reminder enabled' : 'Reminder paused');
    });
  }

  function handleDeleteReminder(id: string) {
    startTransition(async () => {
      const res = await deleteNotificationRule(id);
      if (res.error) toast.error(res.error);
      else toast.success('Reminder deleted');
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Customize your profile, daily targets, scoring weights, reminders, and appearance.
        </p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="goals">Targets &amp; Scoring</TabsTrigger>
          <TabsTrigger value="reminders">Reminders</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
        </TabsList>

        {/* Profile */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Profile Information
              </CardTitle>
              <CardDescription>Manage your display name and local timezone.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="prof-name">Full Name</Label>
                    <Input
                      id="prof-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="prof-username">Username</Label>
                    <Input
                      id="prof-username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prof-tz">Timezone (IANA)</Label>
                  <Input
                    id="prof-tz"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    placeholder="e.g., Asia/Kolkata, America/New_York, UTC"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prof-bio">Bio / Personal Motto</Label>
                  <Textarea
                    id="prof-bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                  />
                </div>
                <Button type="submit" disabled={isPending}>
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Goals & Scoring Weights */}
        <TabsContent value="goals">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-primary" />
                Daily Targets &amp; Scoring Weights
              </CardTitle>
              <CardDescription>
                Configure your daily goals and how your 0–100 performance score is weighted.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveGoals} className="space-y-6 max-w-2xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="goal-learn">Daily Learning Target (mins)</Label>
                    <Input
                      id="goal-learn"
                      type="number"
                      min={0}
                      max={1440}
                      value={learningTarget}
                      onChange={(e) => setLearningTarget(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="goal-ex">Daily Exercise Target (mins)</Label>
                    <Input
                      id="goal-ex"
                      type="number"
                      min={0}
                      max={1440}
                      value={exerciseTarget}
                      onChange={(e) => setExerciseTarget(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="goal-read">Daily Reading Target (mins)</Label>
                    <Input
                      id="goal-read"
                      type="number"
                      min={0}
                      max={1440}
                      value={readingTarget}
                      onChange={(e) => setReadingTarget(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="goal-sleep">Daily Sleep Target (hours)</Label>
                    <Input
                      id="goal-sleep"
                      type="number"
                      step="0.5"
                      min={0}
                      max={24}
                      value={sleepTarget}
                      onChange={(e) => setSleepTarget(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="border-t border-border pt-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Performance Score Weights</h3>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        weightsSum === 100
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      Total: {weightsSum}% (must equal 100%)
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Habits (%)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={wHabit}
                        onChange={(e) => setWHabit(Number(e.target.value))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Learning (%)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={wLearning}
                        onChange={(e) => setWLearning(Number(e.target.value))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Exercise (%)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={wExercise}
                        onChange={(e) => setWExercise(Number(e.target.value))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Reading/Dev (%)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={wReading}
                        onChange={(e) => setWReading(Number(e.target.value))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Consistency (%)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={wConsistency}
                        onChange={(e) => setWConsistency(Number(e.target.value))}
                      />
                    </div>
                  </div>
                </div>

                <Button type="submit" disabled={isPending || weightsSum !== 100}>
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Targets &amp; Weights
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reminders */}
        <TabsContent value="reminders" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                Reminder Rules &amp; Browser Notifications
              </CardTitle>
              <CardDescription>
                Enable or disable individual reminders and schedule custom alerts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleAddReminder} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-4 space-y-1.5">
                  <Label className="text-xs">Reminder Title</Label>
                  <Input
                    placeholder="e.g., Evening DSA Practice"
                    value={remTitle}
                    onChange={(e) => setRemTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="sm:col-span-3 space-y-1.5">
                  <Label className="text-xs">Type</Label>
                  <select
                    value={remType}
                    onChange={(e) => setRemType(e.target.value as ReminderType)}
                    className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="habit">Habit</option>
                    <option value="learning">Learning</option>
                    <option value="exercise">Exercise</option>
                    <option value="daily_summary">Daily Summary</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label className="text-xs">Time</Label>
                  <Input
                    type="time"
                    value={remTime}
                    onChange={(e) => setRemTime(e.target.value)}
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <Button type="submit" className="w-full" disabled={isPending}>
                    <Plus className="h-4 w-4" />
                    Add Reminder
                  </Button>
                </div>
              </form>

              <div className="space-y-2.5">
                {notifications.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No reminders configured yet.
                  </p>
                ) : (
                  notifications.map((rule) => (
                    <div
                      key={rule.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{rule.title}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {rule.reminder_type.replace('_', ' ')} · {rule.reminder_time.slice(0, 5)}
                          {rule.message ? ` — ${rule.message}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={rule.is_enabled}
                          onCheckedChange={(checked) => handleToggleReminder(rule.id, checked)}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => handleDeleteReminder(rule.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences */}
        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle>App Preferences</CardTitle>
              <CardDescription>Theme, time format, and notification permissions.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSavePreferences} className="space-y-5 max-w-xl">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Theme</Label>
                    <select
                      value={themeMode}
                      onChange={(e) => setThemeMode(e.target.value as ThemeMode)}
                      className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="system">System</option>
                      <option value="light">Light</option>
                      <option value="dark">Dark</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Time Format</Label>
                    <select
                      value={timeFormat}
                      onChange={(e) => setTimeFormat(e.target.value as TimeFormat)}
                      className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="12h">12-hour (AM/PM)</option>
                      <option value="24h">24-hour</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Week Starts On</Label>
                    <select
                      value={weekStartsOn}
                      onChange={(e) => setWeekStartsOn(Number(e.target.value) as 0 | 1 | 6)}
                      className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value={1}>Monday</option>
                      <option value={0}>Sunday</option>
                      <option value={6}>Saturday</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
                  <div>
                    <p className="text-sm font-medium">Browser Push Notifications</p>
                    <p className="text-xs text-muted-foreground">
                      Allow PulseHabit to show native browser alerts for scheduled reminders.
                    </p>
                  </div>
                  <Switch
                    checked={browserNotifs}
                    onCheckedChange={handleEnableBrowserNotifications}
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">Daily Completion Summary Reminder</p>
                    <p className="text-xs text-muted-foreground">
                      Evening reminder to review your daily score.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Input
                      type="time"
                      value={dailySummaryTime}
                      onChange={(e) => setDailySummaryTime(e.target.value)}
                      className="w-28"
                    />
                    <Switch
                      checked={dailySummaryEnabled}
                      onCheckedChange={setDailySummaryEnabled}
                    />
                  </div>
                </div>

                <Button type="submit" disabled={isPending}>
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Preferences
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
