'use client';

import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, TrendingDown, TrendingUp } from 'lucide-react';
import { HABIT_CATEGORIES } from '@/lib/constants';
import { formatMinutes, getPastDateRange } from '@/lib/date-utils';
import { calculateDailyPerformance } from '@/lib/scoring';
import type {
  DailyActivity,
  ExerciseSession,
  Habit,
  HabitCompletion,
  LearningSession,
  UserGoals,
} from '@/types/database';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface AnalyticsClientProps {
  todayStr: string;
  currentTimeHHMM: string;
  habits: Habit[];
  completions: HabitCompletion[];
  learningSessions: LearningSession[];
  exerciseSessions: ExerciseSession[];
  dailyActivities: DailyActivity[];
  goals: UserGoals;
}

export function AnalyticsClient({
  todayStr,
  currentTimeHHMM,
  habits,
  completions,
  learningSessions,
  exerciseSessions,
  dailyActivities,
  goals,
}: AnalyticsClientProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(30);

  const filteredHabits = useMemo(() => {
    if (categoryFilter === 'All') return habits;
    return habits.filter((h) => h.category === categoryFilter);
  }, [habits, categoryFilter]);

  const series = useMemo(() => {
    const dates = getPastDateRange(todayStr, rangeDays);
    return dates.map((date) => {
      const perf = calculateDailyPerformance({
        date,
        todayStr,
        currentTimeHHMM,
        habits: filteredHabits,
        completions,
        learningSessions,
        exerciseSessions,
        dailyActivities,
        goals,
      });
      return {
        date,
        label: date.slice(5),
        score: perf.performanceScore,
        completedHabits: perf.completedHabits,
        pendingHabits: perf.pendingHabits + perf.missedHabits,
        learningHours: Math.round((perf.learningMinutes / 60) * 100) / 100,
        exerciseMinutes: perf.exerciseMinutes,
        productiveMinutes: perf.productiveMinutes,
      };
    });
  }, [
    todayStr,
    rangeDays,
    currentTimeHHMM,
    filteredHabits,
    completions,
    learningSessions,
    exerciseSessions,
    dailyActivities,
    goals,
  ]);

  const weeklySlice = series.slice(-7);
  const todayItem = series[series.length - 1];

  const weeklyStats = useMemo(() => {
    const avgScore =
      weeklySlice.length > 0
        ? Math.round(weeklySlice.reduce((s, d) => s + d.score, 0) / weeklySlice.length)
        : 0;
    const totalLearningMins = weeklySlice.reduce((s, d) => s + d.learningHours * 60, 0);
    const totalExerciseMins = weeklySlice.reduce((s, d) => s + d.exerciseMinutes, 0);
    const sorted = [...weeklySlice].sort((a, b) => b.score - a.score);
    return {
      avgScore,
      totalLearningMins,
      totalExerciseMins,
      bestDay: sorted[0],
      lowestDay: sorted[sorted.length - 1],
    };
  }, [weeklySlice]);

  const monthlyStats = useMemo(() => {
    const avgScore =
      series.length > 0
        ? Math.round(series.reduce((s, d) => s + d.score, 0) / series.length)
        : 0;
    const totalProductiveMins = series.reduce((s, d) => s + d.productiveMinutes, 0);
    const totalCompleted = series.reduce((s, d) => s + d.completedHabits, 0);
    return { avgScore, totalProductiveMins, totalCompleted };
  }, [series]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics &amp; Reports</h1>
          <p className="text-sm text-muted-foreground">
            Interactive daily, weekly, and monthly productivity trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={rangeDays}
            onChange={(e) => setRangeDays(Number(e.target.value) as 7 | 14 | 30)}
            className="h-9 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="All">All Habit Categories</option>
            {HABIT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Tabs defaultValue="weekly">
        <TabsList>
          <TabsTrigger value="daily">Daily</TabsTrigger>
          <TabsTrigger value="weekly">Weekly</TabsTrigger>
          <TabsTrigger value="monthly">Monthly ({rangeDays}d)</TabsTrigger>
        </TabsList>

        {/* Daily */}
        <TabsContent value="daily" className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground">Today&apos;s Score</p>
                <p className="text-2xl font-bold mt-1">{todayItem?.score ?? 0}/100</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground">Completed vs Pending</p>
                <p className="text-2xl font-bold mt-1">
                  {todayItem?.completedHabits ?? 0} / {todayItem?.pendingHabits ?? 0}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground">Learning Hours</p>
                <p className="text-2xl font-bold mt-1">{todayItem?.learningHours ?? 0}h</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground">Exercise Duration</p>
                <p className="text-2xl font-bold mt-1">
                  {formatMinutes(todayItem?.exerciseMinutes ?? 0)}
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Weekly */}
        <TabsContent value="weekly" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground">7-Day Average Score</p>
                <p className="text-2xl font-bold mt-1">{weeklyStats.avgScore}/100</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground">Weekly Learning &amp; Exercise</p>
                <p className="text-lg font-bold mt-1">
                  {formatMinutes(weeklyStats.totalLearningMins)} ·{' '}
                  {formatMinutes(weeklyStats.totalExerciseMins)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Best Day</p>
                  <p className="text-lg font-bold mt-1">
                    {weeklyStats.bestDay?.date ?? '—'} ({weeklyStats.bestDay?.score ?? 0})
                  </p>
                </div>
                <Award className="h-5 w-5 text-emerald-500" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Lowest Day</p>
                  <p className="text-lg font-bold mt-1">
                    {weeklyStats.lowestDay?.date ?? '—'} ({weeklyStats.lowestDay?.score ?? 0})
                  </p>
                </div>
                <TrendingDown className="h-5 w-5 text-rose-500" />
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>7-Day Performance Score</CardTitle>
                <CardDescription>Daily score progression (0–100)</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weeklySlice}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="label" fontSize={12} />
                    <YAxis domain={[0, 100]} fontSize={12} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#4f46e5"
                      fill="#6366f1"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Weekly Habit Completion</CardTitle>
                <CardDescription>Completed vs pending/missed habits</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklySlice}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="label" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="completedHabits" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pendingHabits" name="Pending/Missed" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Monthly */}
        <TabsContent value="monthly" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Average Score ({rangeDays}d)</p>
                  <p className="text-2xl font-bold mt-1">{monthlyStats.avgScore}/100</p>
                </div>
                <TrendingUp className="h-5 w-5 text-primary" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground">Total Productive Time</p>
                <p className="text-2xl font-bold mt-1">
                  {formatMinutes(monthlyStats.totalProductiveMins)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground">Total Habit Completions</p>
                <p className="text-2xl font-bold mt-1">{monthlyStats.totalCompleted}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{rangeDays}-Day Performance Graph</CardTitle>
              <CardDescription>Overall score trajectory across the selected window</CardDescription>
            </CardHeader>
            <CardContent className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="label" fontSize={11} />
                  <YAxis domain={[0, 100]} fontSize={12} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="score"
                    name="Score"
                    stroke="#4f46e5"
                    fill="#6366f1"
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
