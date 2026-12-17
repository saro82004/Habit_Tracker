'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  notificationRuleSchema,
  profileSchema,
  userGoalsSchema,
  userSettingsSchema,
} from '@/lib/validations';

function revalidateAll() {
  revalidatePath('/dashboard');
  revalidatePath('/settings');
  revalidatePath('/analytics');
  revalidatePath('/insights');
}

export async function updateProfile(input: unknown) {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid profile data' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      email: user.email ?? '',
      full_name: parsed.data.full_name,
      username: parsed.data.username,
      bio: parsed.data.bio ?? '',
      timezone: parsed.data.timezone,
    });

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function updateUserGoals(input: unknown) {
  const parsed = userGoalsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid goals configuration' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('user_goals')
    .upsert(
      {
        user_id: user.id,
        ...parsed.data,
      },
      { onConflict: 'user_id' }
    );

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function updateUserSettings(input: unknown) {
  const parsed = userSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid settings' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('user_settings')
    .upsert(
      {
        user_id: user.id,
        ...parsed.data,
      },
      { onConflict: 'user_id' }
    );

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function createNotificationRule(input: unknown) {
  const parsed = notificationRuleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid reminder rule' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase.from('notifications').insert({
    user_id: user.id,
    title: parsed.data.title,
    message: parsed.data.message ?? '',
    reminder_type: parsed.data.reminder_type,
    reminder_time: parsed.data.reminder_time,
    is_enabled: parsed.data.is_enabled,
    days_of_week: parsed.data.days_of_week,
    habit_id: parsed.data.habit_id ?? null,
  });

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function toggleNotificationRule(id: string, isEnabled: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('notifications')
    .update({ is_enabled: isEnabled })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function deleteNotificationRule(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}
