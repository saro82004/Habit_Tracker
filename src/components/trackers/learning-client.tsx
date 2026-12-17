'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { BookOpen, Clock, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { createLearningSession, deleteLearningSession } from '@/actions/trackers';
import { LEARNING_SUBJECTS } from '@/lib/constants';
import {
  calculateDurationMinutes,
  formatMinutes,
  formatTimeDisplay,
  getPastDateRange,
} from '@/lib/date-utils';
import type { LearningSession, TimeFormat, UserGoals } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';

interface LearningClientProps {
  sessions: LearningSession[];
  goals: UserGoals;
  todayStr: string;
  timeFormat: TimeFormat;
}

export function LearningClient({ sessions, goals, todayStr, timeFormat }: LearningClientProps) {
  const [subject, setSubject] = useState('Java');
  const [customSubject, setCustomSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [sessionDate, setSessionDate] = useState(todayStr);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [notes, setNotes] = useState('');
  const [isPending, startTransition] = useTransition();

  const computedMinutes = calculateDurationMinutes(startTime, endTime);

  const stats = useMemo(() => {
    const last7 = new Set(getPastDateRange(todayStr, 7));
    const todayMins = sessions
      .filter((s) => s.session_date === todayStr)
      .reduce((sum, s) => sum + s.duration_minutes, 0);
    const weekMins = sessions
      .filter((s) => last7.has(s.session_date))
      .reduce((sum, s) => sum + s.duration_minutes, 0);
    const monthMins = sessions.reduce((sum, s) => sum + s.duration_minutes, 0);

    const bySubject = new Map<string, number>();
    for (const s of sessions) {
      bySubject.set(s.subject, (bySubject.get(s.subject) ?? 0) + s.duration_minutes);
    }
    const subjectData = Array.from(bySubject.entries())
      .map(([name, minutes]) => ({
        name,
        hours: Math.round((minutes / 60) * 10) / 10,
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 6);

    return { todayMins, weekMins, monthMins, subjectData };
  }, [sessions, todayStr]);

  const targetPct = Math.min(
    100,
    Math.round((stats.todayMins / Math.max(1, goals.daily_learning_target_minutes)) * 100)
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPending) return;
    const resolvedSubject = subject === 'Other' ? customSubject.trim() || 'Other' : subject;
    if (computedMinutes <= 0) {
      toast.error('End time must be after start time.');
      return;
    }

    const idempotencyKey =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;

    startTransition(async () => {
      const res = await createLearningSession({
        subject: resolvedSubject,
        topic,
        session_date: sessionDate,
        start_time: startTime,
        end_time: endTime,
        notes,
        idempotency_key: idempotencyKey,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(`Logged ${formatMinutes(computedMinutes)} of ${resolvedSubject}`);
      setTopic('');
      setNotes('');
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const res = await deleteLearningSession(id);
      if (res.error) toast.error(res.error);
      else toast.success('Learning session removed');
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Learning Time Tracker</h1>
        <p className="text-sm text-muted-foreground">
          Track focused study blocks across technologies and compare against your daily target.
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Today&apos;s Learning</p>
            <div className="flex items-baseline justify-between">
              <p className="text-2xl font-bold">{formatMinutes(stats.todayMins)}</p>
              <span className="text-xs text-muted-foreground">
                {targetPct}% of {formatMinutes(goals.daily_learning_target_minutes)}
              </span>
            </div>
            <Progress value={targetPct} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Last 7 Days</p>
            <p className="text-2xl font-bold">{formatMinutes(stats.weekMins)}</p>
            <p className="text-xs text-muted-foreground">Weekly learning total</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Last 30 Days</p>
            <p className="text-2xl font-bold">{formatMinutes(stats.monthMins)}</p>
            <p className="text-xs text-muted-foreground">Monthly learning total</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Log Form */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              Add Learning Session
            </CardTitle>
            <CardDescription>Duration is calculated automatically from start &amp; end times.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="learn-subject">Subject / Technology</Label>
                <select
                  id="learn-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {LEARNING_SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              {subject === 'Other' && (
                <div className="space-y-2">
                  <Label htmlFor="custom-subject">Custom Subject</Label>
                  <Input
                    id="custom-subject"
                    placeholder="e.g., Rust, Machine Learning"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="learn-topic">Topic (optional)</Label>
                  <Input
                    id="learn-topic"
                    placeholder="e.g., Streams & Lambdas"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="learn-date">Date</Label>
                  <Input
                    id="learn-date"
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="learn-start">Start Time</Label>
                  <Input
                    id="learn-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="learn-end">End Time</Label>
                  <Input
                    id="learn-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="rounded-lg bg-secondary/60 px-3 py-2 text-xs flex items-center justify-between">
                <span className="text-muted-foreground">Calculated duration</span>
                <span className="font-semibold text-foreground">
                  {computedMinutes > 0 ? formatMinutes(computedMinutes) : 'Invalid range'}
                </span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="learn-notes">Notes</Label>
                <Textarea
                  id="learn-notes"
                  placeholder="Key takeaways or resources..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Learning Session
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Chart + History */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Hours by Subject (30 Days)</CardTitle>
              <CardDescription>Distribution of your study time across topics</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              {stats.subjectData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  Log your first learning session to see subject analytics.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.subjectData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis fontSize={12} unit="h" />
                    <Tooltip />
                    <Bar dataKey="hours" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Learning Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No learning sessions recorded in the last 30 days.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {sessions.slice(0, 15).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="mt-0.5 rounded-lg bg-indigo-500/10 p-2 text-indigo-500">
                          <BookOpen className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {s.subject}
                            {s.topic ? ` — ${s.topic}` : ''}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-2">
                            <span>{s.session_date}</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatTimeDisplay(s.start_time, timeFormat)} –{' '}
                              {formatTimeDisplay(s.end_time, timeFormat)}
                            </span>
                            <span className="font-medium text-foreground">
                              ({formatMinutes(s.duration_minutes)})
                            </span>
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
