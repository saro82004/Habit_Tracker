'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  deleteHabit,
  seedStarterHabits,
  toggleHabitActive,
  toggleHabitCompletion,
} from '@/actions/habits';
import { CATEGORY_COLORS, HABIT_CATEGORIES, PRIORITY_OPTIONS } from '@/lib/constants';
import { formatMinutes, formatTimeDisplay, isHabitScheduledOnDate } from '@/lib/date-utils';
import type { Habit, HabitCompletion, TimeFormat } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { HabitFormDialog } from './habit-form-dialog';

interface HabitsClientProps {
  habits: Habit[];
  completions: HabitCompletion[];
  todayStr: string;
  timeFormat: TimeFormat;
}

export function HabitsClient({ habits, completions, todayStr, timeFormat }: HabitsClientProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const completedTodaySet = useMemo(
    () => new Set(completions.filter((c) => c.completed_date === todayStr).map((c) => c.habit_id)),
    [completions, todayStr]
  );

  const filteredHabits = useMemo(() => {
    return habits.filter((h) => {
      const matchesSearch =
        h.title.toLowerCase().includes(search.toLowerCase()) ||
        (h.description ?? '').toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === 'All' || h.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [habits, search, categoryFilter]);

  function handleToggleComplete(habit: Habit) {
    if (pendingId === habit.id) return;
    const isCompleted = completedTodaySet.has(habit.id);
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
      else toast.success(!isCompleted ? `Completed "${habit.title}"` : `Marked "${habit.title}" as pending`);
    });
  }

  function handleToggleActive(habit: Habit, checked: boolean) {
    startTransition(async () => {
      const res = await toggleHabitActive(habit.id, checked);
      if (res.error) toast.error(res.error);
      else toast.success(checked ? 'Habit enabled' : 'Habit paused');
    });
  }

  function handleDelete(habit: Habit) {
    startTransition(async () => {
      const res = await deleteHabit(habit.id);
      if (res.error) toast.error(res.error);
      else toast.success('Habit archived (historical reports preserved)');
    });
  }

  function handleSeedStarter() {
    startTransition(async () => {
      const res = await seedStarterHabits();
      if (res.error) toast.error(res.error);
      else toast.success('Added 8 starter habits to your routine!');
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Habits</h1>
          <p className="text-sm text-muted-foreground">
            Create, schedule, and track your daily, weekly, and custom routines.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {habits.length === 0 && (
            <Button variant="outline" onClick={handleSeedStarter} disabled={isPending}>
              <Sparkles className="h-4 w-4" />
              Load Example Habits
            </Button>
          )}
          <Button
            onClick={() => {
              setEditingHabit(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Habit
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search habits..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 rounded-lg border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="All">All Categories</option>
          {HABIT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Habit List */}
      {filteredHabits.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <p className="text-muted-foreground text-sm">
              {habits.length === 0
                ? 'You have no habits yet. Create your first habit or load our example routine.'
                : 'No habits match your current filter.'}
            </p>
            {habits.length === 0 && (
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="h-4 w-4" />
                Create First Habit
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredHabits.map((habit) => {
            const isCompleted = completedTodaySet.has(habit.id);
            const isScheduledToday = isHabitScheduledOnDate(habit, todayStr);
            const catStyle = CATEGORY_COLORS[habit.category];
            const prioStyle = PRIORITY_OPTIONS.find((p) => p.value === habit.priority);

            return (
              <Card
                key={habit.id}
                className={`transition-all ${!habit.is_active ? 'opacity-60' : ''} ${
                  isCompleted ? 'border-emerald-500/40 bg-emerald-500/[0.03]' : ''
                }`}
              >
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      disabled={!habit.is_active || pendingId === habit.id}
                      onClick={() => handleToggleComplete(habit)}
                      className="mt-0.5 shrink-0 text-muted-foreground hover:text-primary transition-colors cursor-pointer disabled:opacity-40"
                      title={isCompleted ? 'Undo completion' : 'Mark completed today'}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                      ) : (
                        <Circle className="h-6 w-6" />
                      )}
                    </button>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-semibold text-sm ${
                            isCompleted ? 'line-through text-muted-foreground' : ''
                          }`}
                        >
                          {habit.title}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${catStyle.bg} ${catStyle.text}`}
                        >
                          {habit.category}
                        </span>
                        {prioStyle && (
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${prioStyle.badgeClass}`}
                          >
                            {prioStyle.label}
                          </span>
                        )}
                        {!isScheduledToday && habit.is_active && (
                          <span className="text-[11px] text-muted-foreground border border-border rounded-full px-2 py-0.5">
                            Not scheduled today
                          </span>
                        )}
                      </div>

                      {habit.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {habit.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {habit.start_time
                            ? `${formatTimeDisplay(habit.start_time, timeFormat)}${
                                habit.end_time ? ` – ${formatTimeDisplay(habit.end_time, timeFormat)}` : ''
                              }`
                            : 'Flexible time'}
                        </span>
                        <span>Target: {formatMinutes(habit.target_duration_minutes)}</span>
                        <span className="capitalize">Schedule: {habit.schedule_type}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {habit.is_active ? 'Active' : 'Paused'}
                      </span>
                      <Switch
                        checked={habit.is_active}
                        onCheckedChange={(checked) => handleToggleActive(habit, checked)}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditingHabit(habit);
                        setDialogOpen(true);
                      }}
                      title="Edit habit"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(habit)}
                      title="Archive habit"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <HabitFormDialog open={dialogOpen} onOpenChange={setDialogOpen} habit={editingHabit} />
    </div>
  );
}
