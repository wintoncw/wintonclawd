import { createAdminClient } from '@/lib/supabase/admin';
import type { UserControlsRow } from '@/lib/supabase/database.types';

/**
 * Admin access controls (migration 008).
 *
 * Every signed-up user can use the app and create API keys. The admin can
 * switch a user's account or bot access off; that state lives in
 * `user_controls`, keyed by lowercase email. No row = everything enabled.
 *
 * Server-only: uses the service-role client.
 */

export interface UserControls {
  email: string;
  accountDisabled: boolean;
  botDisabled: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

function normalize(email: string): string {
  return email.trim().toLowerCase();
}

function toControls(email: string, row: UserControlsRow | null): UserControls {
  return {
    email,
    accountDisabled: row?.account_disabled ?? false,
    botDisabled: row?.bot_disabled ?? false,
    updatedAt: row?.updated_at ?? null,
    updatedBy: row?.updated_by ?? null,
  };
}

export async function getUserControls(email: string): Promise<UserControls> {
  const normalized = normalize(email);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('user_controls')
    .select('*')
    .eq('email', normalized)
    .maybeSingle();

  if (error) {
    // Fail closed: if we cannot read the controls we must not grant access
    // that the admin may have revoked.
    throw new Error(`Failed to read user controls: ${error.message}`);
  }

  return toControls(normalized, data as UserControlsRow | null);
}

export async function isAccountDisabled(email: string): Promise<boolean> {
  return (await getUserControls(email)).accountDisabled;
}

export async function isBotDisabled(email: string): Promise<boolean> {
  return (await getUserControls(email)).botDisabled;
}

export async function setUserControls(
  email: string,
  changes: { accountDisabled?: boolean; botDisabled?: boolean },
  updatedBy: string
): Promise<UserControls> {
  const normalized = normalize(email);
  const current = await getUserControls(normalized);

  const row = {
    email: normalized,
    account_disabled: changes.accountDisabled ?? current.accountDisabled,
    bot_disabled: changes.botDisabled ?? current.botDisabled,
    updated_at: new Date().toISOString(),
    updated_by: updatedBy,
  };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from('user_controls')
    .upsert(row, { onConflict: 'email' });

  if (error) {
    throw new Error(`Failed to update user controls: ${error.message}`);
  }

  return toControls(normalized, row);
}

export async function deleteUserControls(email: string): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from('user_controls')
    .delete()
    .eq('email', normalize(email));
  if (error) {
    throw new Error(`Failed to delete user controls: ${error.message}`);
  }
}

export async function listUserControls(): Promise<UserControls[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from('user_controls').select('*');
  if (error) {
    throw new Error(`Failed to list user controls: ${error.message}`);
  }
  return ((data || []) as UserControlsRow[]).map((row) => toControls(row.email, row));
}
