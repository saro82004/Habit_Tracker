'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Dumbbell, Flame, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { createExerciseSession, deleteExerciseSession } from '@/actions/trackers';
import { EXERCISE_INTENSITIES, EXERCISE_TYPES } from '@/lib/constants';
import { formatMinutes, getPastDateRange } from '@/lib/date-utils';
import type { ExerciseIntensity, ExerciseSession, UserGoals } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';

interface ExerciseClientProps {
  sessions: ExerciseSession[];
  goals: UserGoals;
  todayStr: string;
}

export function ExerciseClient({ sessions, goals, todayStr }: ExerciseClientProps) {
  const [exerciseType, setExerciseType] = useState('Running');
  const [customType, setCustomType] = useState('');
  const [intensity, setIntensity] = useState<ExerciseIntensity>('moderate');
  const [sessionDate, setSessionDate] = useState(todayStr);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [calories, setCalories] = useState('');
  const [notes, setNotes] = useState('');
  const [isPending, startTransition] = useTransition();

  const stats = useMemo(() => {
    const last7Dates = getPastDateRange(todayStr, 7);
    const last7Set = new Set(last7Dates);

    const todayMins = sessions
      .filter((s) => s.session_date === todayStr)
      .reduce((sum, s) => sum + s.duration_minutes, 0);
    const weekMins = sessions
      .filter((s) => last7Set.has(s.session_date))
      .reduce((sum, s) => sum + s.duration_minutes, 0);
    const monthMins = sessions.reduce((sum, s) => sum + s.duration_minutes, 0);

    const weeklyChart = last7Dates.map((d) => ({
      day: d.slice(5),
      minutes: sessions
        .filter((s) => s.session_date === d)
        .reduce((sum, s) => sum + s.duration_minutes, 0),
    }));

    return { todayMins, weekMins, monthMins, weeklyChart };
  }, [sessions, todayStr]);

  const targetPct = Math.min(
    100,
    Math.round((stats.todayMins / Math.max(1, goals.daily_exercise_target_minutes)) * 100)
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPending) return;
    const resolvedType =
      exerciseType === 'Custom Exercise' ? customType.trim() || 'Custom Exercise' : exerciseType;

    const idempotencyKey =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;

    startTransition(async () => {
      const res = await createExerciseSession({
        exercise_type: resolvedType,
        intensity,
        session_date: sessionDate,
        duration_minutes: Number(durationMinutes),
        calories_burned: calories ? Number(calories) : null,
        notes,
        idempotency_key: idempotencyKey,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(`Logged ${durationMinutes}m of ${resolvedType}`);
      setNotes('');
      setCalories('');
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const res = await deleteExerciseSession(id);
      if (res.error) toast.error(res.error);
      else toast.success('Exercise session removed');
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Exercise Time Tracker</h1>
        <p className="text-sm text-muted-foreground">
          Monitor workouts, walking, yoga, and daily movement against your fitness target.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Today&apos;s Exercise</p>
            <div className="flex items-baseline justify-between">
              <p className="text-2xl font-bold">{formatMinutes(stats.todayMins)}</p>
              <span className="text-xs text-muted-foreground">
                {targetPct}% of {formatMinutes(goals.daily_exercise_target_minutes)}
              </span>
            </div>
            <Progress value={targetPct} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Weekly Exercise</p>
            <p className="text-2xl font-bold">{formatMinutes(stats.weekMins)}</p>
            <p className="text-xs text-muted-foreground">Last 7 days total</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Monthly Exercise</p>
            <p className="text-2xl font-bold">{formatMinutes(stats.monthMins)}</p>
            <p className="text-xs text-muted-foreground">Last 30 days total</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              Log Exercise
            </CardTitle>
            <CardDescription>Record any workout, run, yoga, or meditation session.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ex-type">Activity Type</Label>
                <select
                  id="ex-type"
                  value={exerciseType}
                  onChange={(e) => setExerciseType(e.target.value)}
                  className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {EXERCISE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {exerciseType === 'Custom Exercise' && (
                <div className="space-y-2">
                  <Label htmlFor="ex-custom">Custom Exercise Name</Label>
                  <Input
                    id="ex-custom"
                    placeholder="e.g., Badminton, Pilates"
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="ex-intensity">Intensity</Label>
                  <select
                    id="ex-intensity"
                    value={intensity}
                    onChange={(e) => setIntensity(e.target.value as ExerciseIntensity)}
                    className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {EXERCISE_INTENSITIES.map((i) => (
                      <option key={i.value} value={i.value}>
                        {i.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ex-date">Date</Label>
                  <Input
                    id="ex-date"
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="ex-duration">Duration (mins)</Label>
                  <Input
                    id="ex-duration"
                    type="number"
                    min={1}
                    max={1440}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ex-calories">Calories (optional)</Label>
                  <Input
                    id="ex-calories"
                    type="number"
                    min={0}
                    placeholder="e.g., 250"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ex-notes">Notes</Label>
                <Textarea
                  id="ex-notes"
                  placeholder="Distance, sets, or how you felt..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Exercise Session
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>7-Day Exercise Trend</CardTitle>
              <CardDescription>Daily exercise minutes over the past week</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.weeklyChart}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="day" fontSize={12} />
                  <YAxis fontSize={12} unit="m" />
                  <Tooltip />
                  <Bar dataKey="minutes" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Workouts</CardTitle>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No exercise sessions logged in the last 30 days.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {sessions.slice(0, 15).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="mt-0.5 rounded-lg bg-emerald-500/10 p-2 text-emerald-500">
                          <Dumbbell className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {s.exercise_type}{' '}
                            <span className="text-xs font-normal capitalize text-muted-foreground">
                              ({s.intensity})
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-2">
                            <span>{s.session_date}</span>
                            <span className="font-medium text-foreground">
                              {formatMinutes(s.duration_minutes)}
                            </span>
                            {s.calories_burned ? (
                              <span className="inline-flex items-center gap-0.5 text-amber-500">
                                <Flame className="h-3 w-3" />
                                {s.calories_burned} kcal
                              </span>
                            ) : null}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive shrink-0"
                        onClick={() => handleDelete(s.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
