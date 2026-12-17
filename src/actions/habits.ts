'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { habitSchema } from '@/lib/validations';
import { EXAMPLE_HABITS } from '@/lib/constants';

function revalidateAll() {
  revalidatePath('/dashboard');
  revalidatePath('/habits');
  revalidatePath('/calendar');
  revalidatePath('/analytics');
  revalidatePath('/insights');
}

export async function createHabit(input: unknown) {
  const parsed = habitSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid habit data' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase.from('habits').insert({
    user_id: user.id,
    title: parsed.data.title,
    description: parsed.data.description ?? '',
    category: parsed.data.category,
    priority: parsed.data.priority,
    schedule_type: parsed.data.schedule_type,
    scheduled_days: parsed.data.scheduled_days,
    start_time: parsed.data.start_time || null,
    end_time: parsed.data.end_time || null,
    target_duration_minutes: parsed.data.target_duration_minutes,
    is_active: parsed.data.is_active,
  });

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function updateHabit(habitId: string, input: unknown) {
  const parsed = habitSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid habit data' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('habits')
    .update({
      title: parsed.data.title,
      description: parsed.data.description ?? '',
      category: parsed.data.category,
      priority: parsed.data.priority,
      schedule_type: parsed.data.schedule_type,
      scheduled_days: parsed.data.scheduled_days,
      start_time: parsed.data.start_time || null,
      end_time: parsed.data.end_time || null,
      target_duration_minutes: parsed.data.target_duration_minutes,
      is_active: parsed.data.is_active,
    })
    .eq('id', habitId)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function toggleHabitActive(habitId: string, isActive: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('habits')
    .update({ is_active: isActive })
    .eq('id', habitId)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

/**
 * Safe deletion: archives the habit so historical completions & reports are preserved.
 */
export async function deleteHabit(habitId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('habits')
    .update({
      is_active: false,
      archived_at: new Date().toISOString(),
    })
    .eq('id', habitId)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

/**
 * Idempotent completion toggle:
 * - Completing inserts with UNIQUE(habit_id, completed_date) using upsert/ignoreDuplicates
 * - Undoing deletes the completion record for that date
 */
export async function toggleHabitCompletion(
  habitId: string,
  completedDate: string,
  completed: boolean,
  durationMinutes?: number | null
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  if (!/^\d{4}-\d{2}-\d{2}$/.test(completedDate)) {
    return { error: 'Invalid date format' };
  }

  if (completed) {
    const { error } = await supabase.from('habit_completions').upsert(
      {
        user_id: user.id,
        habit_id: habitId,
        completed_date: completedDate,
        duration_minutes: durationMinutes ?? null,
        completed_at: new Date().toISOString(),
      },
      { onConflict: 'habit_id,completed_date', ignoreDuplicates: true }
    );
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from('habit_completions')
      .delete()
      .eq('user_id', user.id)
      .eq('habit_id', habitId)
      .eq('completed_date', completedDate);
    if (error) return { error: error.message };
  }

  revalidateAll();
  return { success: true };
}

export async function seedStarterHabits() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const rows = EXAMPLE_HABITS.map((h) => ({
    user_id: user.id,
    title: h.title,
    description: '',
    category: h.category,
    priority: h.priority,
    schedule_type: 'daily',
    scheduled_days: [0, 1, 2, 3, 4, 5, 6],
    start_time: h.start_time,
    end_time: h.end_time,
    target_duration_minutes: h.target_duration_minutes,
    is_active: true,
  }));

  const { error } = await supabase.from('habits').insert(rows);
  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}
