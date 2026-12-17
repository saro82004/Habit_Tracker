'use client';

import React, { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Dumbbell,
  Flame,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { seedStarterHabits, toggleHabitCompletion } from '@/actions/habits';
import { CATEGORY_COLORS, getPerformanceBadge } from '@/lib/constants';
import { formatMinutes, formatTimeDisplay, isHabitScheduledOnDate } from '@/lib/date-utils';
import type { DailyPerformanceResult } from '@/lib/scoring';
import type { Habit, HabitCompletion, Profile, TimeFormat, UserGoals } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ProgressRing } from '@/components/ui/progress-ring';

interface DashboardClientProps {
  profile: Profile;
  todayStr: string;
  timeFormat: TimeFormat;
  habits: Habit[];
  completions: HabitCompletion[];
  goals: UserGoals;
  performance: DailyPerformanceResult;
}

export function DashboardClient({
  profile,
  todayStr,
  timeFormat,
  habits,
  completions,
  goals,
  performance,
}: DashboardClientProps) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const displayName = profile.username || profile.full_name || 'Achiever';
  const formattedDate = format(parseISO(todayStr), 'EEEE, MMMM d, yyyy');

  const todayHabits = useMemo(
    () => habits.filter((h) => isHabitScheduledOnDate(h, todayStr)),
    [habits, todayStr]
  );

  const completedSet = useMemo(
    () => new Set(completions.filter((c) => c.completed_date === todayStr).map((c) => c.habit_id)),
    [completions, todayStr]
  );

  const completionPct =
    performance.totalHabits > 0
      ? Math.round((performance.completedHabits / performance.totalHabits) * 100)
      : 0;

  function handleToggle(habit: Habit) {
    if (pendingId === habit.id) return;
    const isCompleted = completedSet.has(habit.id);
    setPendingId(habit.id);
    startTransition(async () => {
      const res = await toggleHabitCompletion(
        habit.id,
        todayStr,
        !isCompleted,
        habit.target_duration_minutes
      );
      setPendingId(null);
      if (res.error) toast.error(res.error);
      else toast.success(!isCompleted ? `Completed "${habit.title}"` : `Undid "${habit.title}"`);
    });
  }

  function handleSeed() {
    startTransition(async () => {
      const res = await seedStarterHabits();
      if (res.error) toast.error(res.error);
      else toast.success('Starter habits added!');
    });
  }

  const ringColor =
    performance.performanceScore >= 90
      ? 'text-emerald-500'
      : performance.performanceScore >= 75
      ? 'text-blue-500'
      : performance.performanceScore >= 50
      ? 'text-amber-500'
      : 'text-rose-500';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {formattedDate}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
            Welcome back, {displayName}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Here is your live productivity snapshot and daily performance score.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/learning">
              <BookOpen className="h-4 w-4" />
              Log Learning
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/exercise">
              <Dumbbell className="h-4 w-4" />
              Log Exercise
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/habits">
              <Plus className="h-4 w-4" />
              Manage Habits
            </Link>
          </Button>
        </div>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Habits Progress</p>
              <p className="text-2xl font-bold mt-1">
                {performance.completedHabits}/{performance.totalHabits}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {performance.pendingHabits} pending · {completionPct}% done
              </p>
            </div>
            <ProgressRing
              value={completionPct}
              size={64}
              strokeWidth={6}
              label={`${completionPct}%`}
              colorClass="text-primary"
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">Learning Time</p>
              <BookOpen className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="text-2xl font-bold">{formatMinutes(performance.learningMinutes)}</p>
            <Progress
              value={Math.min(
                100,
                (performance.learningMinutes / Math.max(1, goals.daily_learning_target_minutes)) * 100
              )}
            />
            <p className="text-xs text-muted-foreground">
              Target: {formatMinutes(goals.daily_learning_target_minutes)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">Exercise Time</p>
              <Dumbbell className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-bold">{formatMinutes(performance.exerciseMinutes)}</p>
            <Progress
              value={Math.min(
                100,
                (performance.exerciseMinutes / Math.max(1, goals.daily_exercise_target_minutes)) * 100
              )}
            />
            <p className="text-xs text-muted-foreground">
              Target: {formatMinutes(goals.daily_exercise_target_minutes)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">Productive &amp; Reading</p>
              <Flame className="h-4 w-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold">{formatMinutes(performance.productiveMinutes)}</p>
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
              <span>Reading: {formatMinutes(performance.readingMinutes)}</span>
              <span>Target: {formatMinutes(goals.daily_reading_target_minutes)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content: Performance Score + Today's Habits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Performance Score Card */}
        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Daily Performance Score
                </CardTitle>
                <CardDescription>Calculated live from your actual records</CardDescription>
              </div>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPerformanceBadge(
                  performance.performanceCategory
                )}`}
              >
                {performance.performanceCategory}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 flex-1">
            <div className="flex items-center gap-5">
              <ProgressRing
                value={performance.performanceScore}
                size={116}
                strokeWidth={10}
                label={`${performance.performanceScore}`}
                sublabel="out of 100"
                colorClass={ringColor}
              />
              <div className="space-y-1.5 text-sm flex-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Habits</span>
                  <span className="font-medium">
                    {performance.breakdown.habitScore}/{performance.breakdown.habitMax}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Learning</span>
                  <span className="font-medium">
                    {performance.breakdown.learningScore}/{performance.breakdown.learningMax}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Exercise</span>
                  <span className="font-medium">
                    {performance.breakdown.exerciseScore}/{performance.breakdown.exerciseMax}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Reading &amp; Dev</span>
                  <span className="font-medium">
                    {performance.breakdown.readingDevScore}/{performance.breakdown.readingDevMax}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Consistency</span>
                  <span className="font-medium">
                    {performance.breakdown.consistencyScore}/{performance.breakdown.consistencyMax}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-secondary/60 p-3.5 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-primary" />
                Score Explanation &amp; Suggestions
              </p>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {performance.suggestions.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-primary mt-0.5">•</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Today's Scheduled Habits Checklist */}
        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle>Today&apos;s Habits</CardTitle>
              <CardDescription>
                {performance.completedHabits} completed · {performance.pendingHabits} remaining
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/habits">
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex-1">
            {todayHabits.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-muted-foreground">
                  No habits scheduled for today yet.
                </p>
                <div className="flex justify-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleSeed} disabled={isPending}>
                    <Sparkles className="h-4 w-4" />
                    Load 8 Example Habits
                  </Button>
                  <Button asChild size="sm">
                    <Link href="/habits">Create Habit</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {todayHabits.map((habit) => {
                  const isCompleted = completedSet.has(habit.id);
                  const cat = CATEGORY_COLORS[habit.category];
                  return (
                    <div
                      key={habit.id}
                      className={`flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors ${
                        isCompleted
                          ? 'border-emerald-500/30 bg-emerald-500/[0.04]'
                          : 'border-border hover:bg-secondary/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          disabled={pendingId === habit.id}
                          onClick={() => handleToggle(habit)}
                          className="shrink-0 text-muted-foreground hover:text-primary cursor-pointer"
                          title={isCompleted ? 'Undo completion' : 'Mark completed'}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${
                              isCompleted ? 'line-through text-muted-foreground' : ''
                            }`}
                          >
                            {habit.title}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${cat.bg} ${cat.text}`}>
                              {habit.category}
                            </span>
                            {habit.start_time && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatTimeDisplay(habit.start_time, timeFormat)}
                              </span>
                            )}
                            <span>{formatMinutes(habit.target_duration_minutes)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
