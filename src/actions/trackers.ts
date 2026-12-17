'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { calculateDurationMinutes } from '@/lib/date-utils';
import {
  dailyActivitySchema,
  exerciseSessionSchema,
  learningSessionSchema,
} from '@/lib/validations';

function revalidateTrackers() {
  revalidatePath('/dashboard');
  revalidatePath('/learning');
  revalidatePath('/exercise');
  revalidatePath('/activities');
  revalidatePath('/calendar');
  revalidatePath('/analytics');
  revalidatePath('/insights');
}

export async function createLearningSession(input: unknown) {
  const parsed = learningSessionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid learning session' };
  }

  const duration = calculateDurationMinutes(parsed.data.start_time, parsed.data.end_time);
  if (duration <= 0) {
    return { error: 'End time must be after start time' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase.from('learning_sessions').insert({
    user_id: user.id,
    subject: parsed.data.subject,
    topic: parsed.data.topic ?? '',
    session_date: parsed.data.session_date,
    start_time: parsed.data.start_time,
    end_time: parsed.data.end_time,
    duration_minutes: duration,
    notes: parsed.data.notes ?? '',
    idempotency_key: parsed.data.idempotency_key ?? null,
  });

  if (error) {
    if (error.code === '23505') return { success: true, deduplicated: true };
    return { error: error.message };
  }

  revalidateTrackers();
  return { success: true };
}

export async function deleteLearningSession(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('learning_sessions')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  revalidateTrackers();
  return { success: true };
}

export async function createExerciseSession(input: unknown) {
  const parsed = exerciseSessionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid exercise session' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase.from('exercise_sessions').insert({
    user_id: user.id,
    exercise_type: parsed.data.exercise_type,
    intensity: parsed.data.intensity,
    session_date: parsed.data.session_date,
    start_time: parsed.data.start_time || null,
    end_time: parsed.data.end_time || null,
    duration_minutes: parsed.data.duration_minutes,
    calories_burned: parsed.data.calories_burned ?? null,
    notes: parsed.data.notes ?? '',
    idempotency_key: parsed.data.idempotency_key ?? null,
  });

  if (error) {
    if (error.code === '23505') return { success: true, deduplicated: true };
    return { error: error.message };
  }

  revalidateTrackers();
  return { success: true };
}

export async function deleteExerciseSession(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('exercise_sessions')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  revalidateTrackers();
  return { success: true };
}

export async function createDailyActivity(input: unknown) {
  const parsed = dailyActivitySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid daily activity' };
  }

  const duration = calculateDurationMinutes(parsed.data.start_time, parsed.data.end_time);
  if (duration <= 0) {
    return { error: 'End time must be after start time' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase.from('daily_activities').insert({
    user_id: user.id,
    title: parsed.data.title,
    category: parsed.data.category,
    activity_date: parsed.data.activity_date,
    start_time: parsed.data.start_time,
    end_time: parsed.data.end_time,
    duration_minutes: duration,
    notes: parsed.data.notes ?? '',
    status: parsed.data.status,
    idempotency_key: parsed.data.idempotency_key ?? null,
  });

  if (error) {
    if (error.code === '23505') return { success: true, deduplicated: true };
    return { error: error.message };
  }

  revalidateTrackers();
  return { success: true };
}

export async function updateDailyActivityStatus(
  id: string,
  status: 'planned' | 'in_progress' | 'completed' | 'missed'
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('daily_activities')
    .update({ status })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  revalidateTrackers();
  return { success: true };
}

export async function deleteDailyActivity(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('daily_activities')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  revalidateTrackers();
  return { success: true };
}
