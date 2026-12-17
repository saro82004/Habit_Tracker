'use client';

import React, { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  parseISO,
  startOfMonth,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import { getPerformanceBadge } from '@/lib/constants';
import { formatMinutes } from '@/lib/date-utils';
import { calculateDailyPerformance } from '@/lib/scoring';
import type {
  DailyActivity,
  ExerciseSession,
  Habit,
  HabitCompletion,
  LearningSession,
  PerformanceCategory,
  UserGoals,
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ProgressRing } from '@/components/ui/progress-ring';

interface CalendarClientProps {
  todayStr: string;
  currentTimeHHMM: string;
  habits: Habit[];
  completions: HabitCompletion[];
  learningSessions: LearningSession[];
  exerciseSessions: ExerciseSession[];
  dailyActivities: DailyActivity[];
  goals: UserGoals;
}

const DOT_COLOR: Record<PerformanceCategory, string> = {
  Excellent: 'bg-emerald-500',
  Good: 'bg-blue-500',
  Average: 'bg-amber-500',
  Poor: 'bg-rose-500',
};

export function CalendarClient({
  todayStr,
  currentTimeHHMM,
  habits,
  completions,
  learningSessions,
  exerciseSessions,
  dailyActivities,
  goals,
}: CalendarClientProps) {
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(parseISO(todayStr)));
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const monthDays = useMemo(() => {
    return eachDayOfInterval({
      start: startOfMonth(currentMonth),
      end: endOfMonth(currentMonth),
    });
  }, [currentMonth]);

  const leadingEmptyDays = getDay(startOfMonth(currentMonth)); // 0=Sun..6=Sat

  const performanceByDate = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calculateDailyPerformance>>();
    for (const d of monthDays) {
      const dateStr = format(d, 'yyyy-MM-dd');
      const perf = calculateDailyPerformance({
        date: dateStr,
        todayStr,
        currentTimeHHMM,
        habits,
        completions,
        learningSessions,
        exerciseSessions,
        dailyActivities,
        goals,
      });
      map.set(dateStr, perf);
    }
    return map;
  }, [
    monthDays,
    todayStr,
    currentTimeHHMM,
    habits,
    completions,
    learningSessions,
    exerciseSessions,
    dailyActivities,
    goals,
  ]);

  const selectedReport = useMemo(() => {
    return (
      performanceByDate.get(selectedDate) ??
      calculateDailyPerformance({
        date: selectedDate,
        todayStr,
        currentTimeHHMM,
        habits,
        completions,
        learningSessions,
        exerciseSessions,
        dailyActivities,
        goals,
      })
    );
  }, [
    selectedDate,
    performanceByDate,
    todayStr,
    currentTimeHHMM,
    habits,
    completions,
    learningSessions,
    exerciseSessions,
    dailyActivities,
    goals,
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Performance Calendar</h1>
        <p className="text-sm text-muted-foreground">
          Click any date to inspect completed habits, missed habits, and your daily score report.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>{format(currentMonth, 'MMMM yyyy')}</CardTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setCurrentMonth(startOfMonth(parseISO(todayStr)));
                  setSelectedDate(todayStr);
                }}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-7 text-center text-xs font-medium text-muted-foreground">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="py-1.5">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: leadingEmptyDays }).map((_, i) => (
                <div key={`empty-${i}`} className="h-14 sm:h-16" />
              ))}

              {monthDays.map((day) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const perf = performanceByDate.get(dateStr);
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === todayStr;
                const isFuture = dateStr > todayStr;
                const hasActivity =
                  perf &&
                  (perf.completedHabits > 0 ||
                    perf.learningMinutes > 0 ||
                    perf.exerciseMinutes > 0 ||
                    perf.totalHabits > 0);

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className={`h-14 sm:h-16 rounded-lg border p-1.5 flex flex-col items-center justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'border-primary bg-primary/10 ring-1 ring-primary'
                        : 'border-border hover:bg-secondary/60'
                    } ${isToday ? 'font-bold' : ''}`}
                  >
                    <span className="text-xs">{format(day, 'd')}</span>
                    {!isFuture && hasActivity && perf ? (
                      <div className="flex flex-col items-center gap-0.5">
                        <span className={`h-2 w-2 rounded-full ${DOT_COLOR[perf.performanceCategory]}`} />
                        <span className="text-[10px] text-muted-foreground">{perf.performanceScore}</span>
                      </div>
                    ) : (
                      <span className="text-[10px] text-muted-foreground/50">—</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-muted-foreground border-t border-border">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Excellent (90–100)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Good (75–89)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Average (50–74)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Poor (0–49)
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Selected Day Full Report */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{format(parseISO(selectedDate), 'EEEE, MMM d, yyyy')}</CardTitle>
                <CardDescription>Daily Performance Report</CardDescription>
              </div>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPerformanceBadge(
                  selectedReport.performanceCategory
                )}`}
              >
                {selectedReport.performanceCategory}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-5">
              <ProgressRing
                value={selectedReport.performanceScore}
                size={96}
                strokeWidth={8}
                label={`${selectedReport.performanceScore}`}
                sublabel="/ 100"
              />
              <div className="space-y-1 text-sm">
                <p>
                  Habits: <span className="font-semibold">{selectedReport.completedHabits}/{selectedReport.totalHabits}</span>
                </p>
                <p>
                  Learning: <span className="font-semibold">{formatMinutes(selectedReport.learningMinutes)}</span>
                </p>
                <p>
                  Exercise: <span className="font-semibold">{formatMinutes(selectedReport.exerciseMinutes)}</span>
                </p>
                <p>
                  Reading: <span className="font-semibold">{formatMinutes(selectedReport.readingMinutes)}</span>
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Completed Habits ({selectedReport.completedHabitTitles.length})
              </p>
              {selectedReport.completedHabitTitles.length === 0 ? (
                <p className="text-xs text-muted-foreground">None recorded for this date.</p>
              ) : (
                <ul className="space-y-1">
                  {selectedReport.completedHabitTitles.map((t, i) => (
                    <li key={i} className="text-xs flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {selectedReport.missedHabitTitles.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Missed Habits ({selectedReport.missedHabitTitles.length})
                </p>
                <ul className="space-y-1">
                  {selectedReport.missedHabitTitles.map((t, i) => (
                    <li key={i} className="text-xs flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                      <XCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-lg bg-secondary/60 p-3 space-y-1">
              <p className="text-xs font-semibold">Score Breakdown</p>
              {selectedReport.breakdown.explanations.map((exp, idx) => (
                <p key={idx} className="text-xs text-muted-foreground">
                  • {exp}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
