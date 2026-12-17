'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Clock, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  createDailyActivity,
  deleteDailyActivity,
  updateDailyActivityStatus,
} from '@/actions/trackers';
import { CATEGORY_COLORS, HABIT_CATEGORIES } from '@/lib/constants';
import { calculateDurationMinutes, formatMinutes, formatTimeDisplay } from '@/lib/date-utils';
import type { ActivityStatus, DailyActivity, HabitCategory, TimeFormat } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface ActivitiesClientProps {
  activities: DailyActivity[];
  todayStr: string;
  timeFormat: TimeFormat;
}

const STATUS_BADGE: Record<ActivityStatus, string> = {
  completed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  in_progress: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
  planned: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  missed: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
};

export function ActivitiesClient({ activities, todayStr, timeFormat }: ActivitiesClientProps) {
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Work / Productivity');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [status, setStatus] = useState<ActivityStatus>('completed');
  const [notes, setNotes] = useState('');
  const [isPending, startTransition] = useTransition();

  const duration = calculateDurationMinutes(startTime, endTime);

  const dayTimeline = useMemo(() => {
    return activities
      .filter((a) => a.activity_date === selectedDate)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [activities, selectedDate]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPending) return;
    if (duration <= 0) {
      toast.error('End time must be after start time.');
      return;
    }

    const idempotencyKey =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;

    startTransition(async () => {
      const res = await createDailyActivity({
        title,
        category,
        activity_date: selectedDate,
        start_time: startTime,
        end_time: endTime,
        notes,
        status,
        idempotency_key: idempotencyKey,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success('Activity added to timeline');
      setTitle('');
      setNotes('');
    });
  }

  function handleStatusChange(id: string, nextStatus: ActivityStatus) {
    startTransition(async () => {
      const res = await updateDailyActivityStatus(id, nextStatus);
      if (res.error) toast.error(res.error);
      else toast.success(`Status updated to ${nextStatus.replace('_', ' ')}`);
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const res = await deleteDailyActivity(id);
      if (res.error) toast.error(res.error);
      else toast.success('Activity removed');
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daily Activities Timeline</h1>
          <p className="text-sm text-muted-foreground">
            Record chronological daily activities with duplicate-submission protection.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="timeline-date" className="text-xs text-muted-foreground">
            Viewing date:
          </Label>
          <Input
            id="timeline-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-auto"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              Record Activity
            </CardTitle>
            <CardDescription>Log a time-blocked task or routine for {selectedDate}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="act-title">Activity Name</Label>
                <Input
                  id="act-title"
                  placeholder="e.g., Read Clean Code chapter 3"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="act-cat">Category</Label>
                  <select
                    id="act-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as HabitCategory)}
                    className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {HABIT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="act-status">Completion Status</Label>
                  <select
                    id="act-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ActivityStatus)}
                    className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="completed">Completed</option>
                    <option value="in_progress">In Progress</option>
                    <option value="planned">Planned</option>
                    <option value="missed">Missed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="act-start">Start Time</Label>
                  <Input
                    id="act-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="act-end">End Time</Label>
                  <Input
                    id="act-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="rounded-lg bg-secondary/60 px-3 py-2 text-xs flex items-center justify-between">
                <span className="text-muted-foreground">Duration</span>
                <span className="font-semibold">
                  {duration > 0 ? formatMinutes(duration) : 'Invalid time range'}
                </span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="act-notes">Notes</Label>
                <Textarea
                  id="act-notes"
                  placeholder="Optional reflections or outcomes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Add to Timeline
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Chronological Timeline ({selectedDate})</CardTitle>
            <CardDescription>{dayTimeline.length} activity block(s) recorded</CardDescription>
          </CardHeader>
          <CardContent>
            {dayTimeline.length === 0 ? (
              <p className="text-sm text-muted-foreground py-12 text-center">
                No activities logged for {selectedDate} yet.
              </p>
            ) : (
              <div className="relative border-l-2 border-border ml-3 pl-6 space-y-5">
                {dayTimeline.map((item) => {
                  const catStyle = CATEGORY_COLORS[item.category];
                  return (
                    <div key={item.id} className="relative">
                      <span className="absolute -left-[31px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-background bg-primary" />
                      <div className="rounded-lg border border-border bg-card p-3.5 space-y-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm">{item.title}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatTimeDisplay(item.start_time, timeFormat)} –{' '}
                                {formatTimeDisplay(item.end_time, timeFormat)}
                              </span>
                              <span>· {formatMinutes(item.duration_minutes)}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${catStyle.bg} ${catStyle.text}`}
                            >
                              {item.category}
                            </span>
                            <select
                              value={item.status}
                              onChange={(e) =>
                                handleStatusChange(item.id, e.target.value as ActivityStatus)
                              }
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border-0 cursor-pointer ${
                                STATUS_BADGE[item.status]
                              }`}
                            >
                              <option value="completed">Completed</option>
                              <option value="in_progress">In Progress</option>
                              <option value="planned">Planned</option>
                              <option value="missed">Missed</option>
                            </select>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              onClick={() => handleDelete(item.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                        {item.notes && (
                          <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/70" />
                            {item.notes}
                          </p>
                        )}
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
