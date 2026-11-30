import crypto from 'crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { isAccountDisabled } from '@/lib/access/controls';
import type { ApiKeyRow } from '@/lib/supabase/database.types';

/**
 * API key as seen by owners and the admin. `id` is the api_keys primary key
 * (uuid column `id`) and is the identifier used by every key route
 * (/api/user/api-keys and /api/admin/api-keys). The full key is never
 * returned from list calls, only `keyPreview`.
 */
export interface ApiKeySummary {
  id: string;
  userEmail: string;
  name: string;
  keyPreview: string;
  createdAt: string;
  lastUsedAt: string | null;
  disabled: boolean;
}

export const MAX_API_KEYS_PER_USER = 10;
export const MAX_API_KEY_NAME_LENGTH = 60;

interface AdminSettingsRow {
  id: string;
  password_hash: string;
  password_changed: boolean;
  created_at: string;
  updated_at: string;
}

// Helper to get Supabase admin client
async function getSupabase() {
  return createAdminClient();
}

// ============ Admin Settings ============

export async function getPasswordHash(): Promise<string> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from('admin_settings')
    .select('password_hash')
    .eq('id', 'default')
    .single();

  const row = data as AdminSettingsRow | null;
  // No default password: an admin hash must be set at setup (see scripts/hash-admin-password.mjs).
  // An empty hash never matches, so admin login is disabled until one is set.
  return row?.password_hash || '';
}

export async function setPasswordHash(hash: string): Promise<void> {
  const supabase = await getSupabase();
  await supabase
    .from('admin_settings')
    .upsert({
      id: 'default',
      password_hash: hash,
      password_changed: true,
      updated_at: new Date().toISOString(),
    });
}

export async function isPasswordChanged(): Promise<boolean> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from('admin_settings')
    .select('password_changed')
    .eq('id', 'default')
    .single();

  const row = data as AdminSettingsRow | null;
  return row?.password_changed ?? false;
}

// ============ User access ============

/**
 * Kept for existing callers. There is no allowlist any more: every signed-up
 * user is allowed unless the admin disabled the account.
 */
export async function isUserAllowed(email: string): Promise<boolean> {
  return !(await isAccountDisabled(email));
}

// ============ API Keys ============

export function generateApiKey(): string {
  return `wc_${crypto.randomBytes(24).toString('hex')}`;
}

export function previewKey(key: string): string {
  return key.substring(0, 10) + '...';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** api_keys.id is a uuid; anything else can never match a key. */
export function isValidApiKeyId(id: string): boolean {
  return UUID_RE.test(id);
}

const SUMMARY_COLUMNS = 'id, key, user_id, name, created_at, last_used_at, disabled';

function toSummary(row: Pick<ApiKeyRow, 'id' | 'key' | 'user_id' | 'name' | 'created_at' | 'last_used_at' | 'disabled'>): ApiKeySummary {
  return {
    id: row.id,
    userEmail: row.user_id,
    name: row.name,
    keyPreview: previewKey(row.key),
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
    disabled: row.disabled,
  };
}

/** All keys (admin view), newest first. */
export async function listAllApiKeys(): Promise<ApiKeySummary[]> {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('api_keys')
    .select(SUMMARY_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to list API keys: ${error.message}`);
  return ((data || []) as ApiKeyRow[]).map(toSummary);
}

/** Keys owned by one user, newest first. */
export async function listApiKeysForUser(email: string): Promise<ApiKeySummary[]> {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('api_keys')
    .select(SUMMARY_COLUMNS)
    .eq('user_id', email.toLowerCase())
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to list API keys: ${error.message}`);
  return ((data || []) as ApiKeyRow[]).map(toSummary);
}

export async function countApiKeysForUser(email: string): Promise<number> {
  const supabase = await getSupabase();
  const { count, error } = await supabase
    .from('api_keys')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', email.toLowerCase());
  if (error) throw new Error(`Failed to count API keys: ${error.message}`);
  return count ?? 0;
}

/** Creates a key for the user. Returns the full key; it is never shown again. */
export async function createApiKeyForUser(
  email: string,
  name: string
): Promise<{ id: string; key: string; name: string; createdAt: string }> {
  const supabase = await getSupabase();
  const key = generateApiKey();
  const createdAt = new Date().toISOString();

  const { data, error } = await supabase
    .from('api_keys')
    .insert({ key, user_id: email.toLowerCase(), name, created_at: createdAt })
    .select('id, name, created_at')
    .single();

  if (error || !data) {
    throw new Error('Failed to create API key');
  }

  return { id: data.id, key, name: data.name, createdAt: data.created_at };
}

/**
 * Deletes a key by id. When ownerEmail is given, only deletes it if that user
 * owns it. Returns false if no matching key was found.
 */
export async function deleteApiKeyById(id: string, ownerEmail?: string): Promise<boolean> {
  if (!isValidApiKeyId(id)) return false;
  const supabase = await getSupabase();
  let query = supabase.from('api_keys').delete().eq('id', id);
  if (ownerEmail) query = query.eq('user_id', ownerEmail.toLowerCase());
  const { data, error } = await query.select('id');
  if (error) throw new Error(`Failed to delete API key: ${error.message}`);
  return (data || []).length > 0;
}

/** Sets the admin disabled flag on a key. Returns false if the key does not exist. */
export async function setApiKeyDisabled(id: string, disabled: boolean): Promise<boolean> {
  if (!isValidApiKeyId(id)) return false;
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('api_keys')
    .update({ disabled })
    .eq('id', id)
    .select('id');
  if (error) throw new Error(`Failed to update API key: ${error.message}`);
  return (data || []).length > 0;
}

export async function deleteApiKeysForUser(email: string): Promise<void> {
  const supabase = await getSupabase();
  const { error } = await supabase
    .from('api_keys')
    .delete()
    .eq('user_id', email.toLowerCase());
  if (error) throw new Error(`Failed to delete API keys: ${error.message}`);
}

/** Looks up a key row by its full secret value. No access checks. */
export async function findApiKey(key: string): Promise<ApiKeyRow | null> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from('api_keys')
    .select('*')
    .eq('key', key)
    .maybeSingle();
  return (data as ApiKeyRow | null) ?? null;
}

/** Records that a key was just used. Errors are logged, never thrown. */
export async function touchApiKey(id: string): Promise<void> {
  try {
    const supabase = await getSupabase();
    await supabase
      .from('api_keys')
      .update({ last_used_at: new Date().toISOString() })
      .eq('id', id);
  } catch (error) {
    console.error('Failed to update api key last_used_at:', error);
  }
}
