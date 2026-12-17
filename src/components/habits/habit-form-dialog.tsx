'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { createHabit, updateHabit } from '@/actions/habits';
import { DAYS_OF_WEEK, HABIT_CATEGORIES, PRIORITY_OPTIONS } from '@/lib/constants';
import { calculateDurationMinutes } from '@/lib/date-utils';
import type { Habit, HabitCategory, HabitPriority, ScheduleType } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface HabitFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habit?: Habit | null;
}

export function HabitFormDialog({ open, onOpenChange, habit }: HabitFormDialogProps) {
  const isEdit = Boolean(habit);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Learning');
  const [priority, setPriority] = useState<HabitPriority>('medium');
  const [scheduleType, setScheduleType] = useState<ScheduleType>('daily');
  const [scheduledDays, setScheduledDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [targetDuration, setTargetDuration] = useState<number>(30);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (habit) {
      setTitle(habit.title);
      setDescription(habit.description ?? '');
      setCategory(habit.category);
      setPriority(habit.priority);
      setScheduleType(habit.schedule_type);
      setScheduledDays(habit.scheduled_days ?? [0, 1, 2, 3, 4, 5, 6]);
      setStartTime(habit.start_time ? habit.start_time.slice(0, 5) : '');
      setEndTime(habit.end_time ? habit.end_time.slice(0, 5) : '');
      setTargetDuration(habit.target_duration_minutes);
    } else {
      setTitle('');
      setDescription('');
      setCategory('Learning');
      setPriority('medium');
      setScheduleType('daily');
      setScheduledDays([0, 1, 2, 3, 4, 5, 6]);
      setStartTime('');
      setEndTime('');
      setTargetDuration(30);
    }
  }, [habit, open]);

  useEffect(() => {
    if (startTime && endTime) {
      const mins = calculateDurationMinutes(startTime, endTime);
      if (mins > 0) setTargetDuration(mins);
    }
  }, [startTime, endTime]);

  function toggleDay(day: number) {
    setScheduledDays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day].sort()
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        description,
        category,
        priority,
        schedule_type: scheduleType,
        scheduled_days: scheduleType === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : scheduledDays,
        start_time: startTime || null,
        end_time: endTime || null,
        target_duration_minutes: Number(targetDuration),
        is_active: habit ? habit.is_active : true,
      };

      const res = isEdit && habit ? await updateHabit(habit.id, payload) : await createHabit(payload);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(isEdit ? 'Habit updated' : 'Habit created');
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Habit' : 'Create New Habit'}</DialogTitle>
          <DialogDescription>
            Configure your habit schedule, category, priority, and target duration.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="habit-title">Habit Title</Label>
            <Input
              id="habit-title"
              placeholder="e.g., Learn Java – 2 hours"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="habit-category">Category</Label>
              <select
                id="habit-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as HabitCategory)}
                className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {HABIT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="habit-priority">Priority</Label>
              <select
                id="habit-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as HabitPriority)}
                className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="habit-schedule">Schedule Type</Label>
            <select
              id="habit-schedule"
              value={scheduleType}
              onChange={(e) => {
                const next = e.target.value as ScheduleType;
                setScheduleType(next);
                if (next === 'daily') setScheduledDays([0, 1, 2, 3, 4, 5, 6]);
                if (next === 'weekly') setScheduledDays([1, 3, 5]);
              }}
              className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="daily">Daily (Every day)</option>
              <option value="weekly">Weekly (Specific days)</option>
              <option value="custom">Custom Schedule</option>
            </select>
          </div>

          {scheduleType !== 'daily' && (
            <div className="space-y-2">
              <Label>Scheduled Days</Label>
              <div className="flex flex-wrap gap-1.5">
                {DAYS_OF_WEEK.map((d) => {
                  const active = scheduledDays.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => toggleDay(d.value)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-secondary text-muted-foreground border-border hover:text-foreground'
                      }`}
                    >
                      {d.short}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="habit-start">Start Time</Label>
              <Input
                id="habit-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="habit-end">End Time</Label>
              <Input
                id="habit-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="habit-duration">Target (mins)</Label>
              <Input
                id="habit-duration"
                type="number"
                min={1}
                max={1440}
                value={targetDuration}
                onChange={(e) => setTargetDuration(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="habit-desc">Description / Notes</Label>
            <Textarea
              id="habit-desc"
              placeholder="Optional details or cues for this habit..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Create Habit'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
