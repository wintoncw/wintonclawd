import { NextResponse } from 'next/server';
import type { User } from '@supabase/supabase-js';
import { isAdminAuthenticated } from '@/lib/admin/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  listUserControls,
  setUserControls,
  deleteUserControls,
  getUserControls,
} from '@/lib/access/controls';
import { deleteApiKeysForUser } from '@/lib/admin/storage';

// Admin monitoring of users. There is no approval step: anyone can sign up.
// The admin can disable a user's account or bot access, or delete the user.

interface AdminUserView {
  id: string | null; // Supabase Auth user id; null for legacy emails with keys but no auth account
  email: string;
  name: string | null;
  createdAt: string | null;
  lastSignInAt: string | null;
  accountDisabled: boolean;
  botDisabled: boolean;
  apiKeyCount: number;
  lastApiUseAt: string | null;
}

// Supabase Auth ban used to enforce "account disabled" at the auth layer too,
// so a disabled user cannot refresh their session or hit RLS-guarded tables
// from the browser. ~100 years.
const DISABLED_BAN_DURATION = '876000h';

async function listAllAuthUsers(): Promise<User[]> {
  const supabase = createAdminClient();
  const users: User[] = [];
  const perPage = 1000;
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`Failed to list auth users: ${error.message}`);
    users.push(...data.users);
    if (data.users.length < perPage) break;
  }
  return users;
}

async function findAuthUserByEmail(email: string): Promise<User | null> {
  const users = await listAllAuthUsers();
  return users.find((u) => u.email?.toLowerCase() === email) ?? null;
}

/** Applies or lifts the Supabase Auth ban (one retry). Returns an error message or null. */
async function syncAuthBan(email: string, disabled: boolean): Promise<string | null> {
  let lastError = 'unknown error';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const authUser = await findAuthUserByEmail(email);
      if (!authUser) return null; // no auth account (legacy key-only user)
      const supabase = createAdminClient();
      const { error } = await supabase.auth.admin.updateUserById(authUser.id, {
        ban_duration: disabled ? DISABLED_BAN_DURATION : 'none',
      });
      if (!error) return null;
      lastError = error.message;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
  }
  return lastError;
}

function laterOf(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.includes('@') ? email : null;
}

/** GET -> { users: AdminUserView[] } */
export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = createAdminClient();
    const [authUsers, controls, keysResult, usageResult] = await Promise.all([
      listAllAuthUsers(),
      listUserControls(),
      supabase.from('api_keys').select('user_id, last_used_at'),
      // Recent successful bot calls; covers activity from before api_keys.last_used_at existed.
      supabase
        .from('api_usage_log')
        .select('user_id, created_at')
        .lt('status_code', 400)
        .not('user_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(5000),
    ]);

    if (keysResult.error) throw keysResult.error;
    if (usageResult.error) throw usageResult.error;

    const users = new Map<string, AdminUserView>();
    const blank = (email: string): AdminUserView => ({
      id: null,
      email,
      name: null,
      createdAt: null,
      lastSignInAt: null,
      accountDisabled: false,
      botDisabled: false,
      apiKeyCount: 0,
      lastApiUseAt: null,
    });

    for (const u of authUsers) {
      const email = u.email?.toLowerCase();
      if (!email) continue;
      const meta = u.user_metadata || {};
      users.set(email, {
        ...blank(email),
        id: u.id,
        name: meta.display_name || meta.full_name || meta.name || null,
        createdAt: u.created_at || null,
        lastSignInAt: u.last_sign_in_at || null,
      });
    }

    for (const key of (keysResult.data || []) as { user_id: string; last_used_at: string | null }[]) {
      const email = key.user_id.toLowerCase();
      const entry = users.get(email) ?? blank(email);
      entry.apiKeyCount += 1;
      entry.lastApiUseAt = laterOf(entry.lastApiUseAt, key.last_used_at);
      users.set(email, entry);
    }

    for (const log of (usageResult.data || []) as { user_id: string | null; created_at: string }[]) {
      if (!log.user_id) continue;
      const entry = users.get(log.user_id.toLowerCase());
      if (entry) entry.lastApiUseAt = laterOf(entry.lastApiUseAt, log.created_at);
    }

    for (const c of controls) {
      const entry = users.get(c.email);
      // Controls for emails with no account and no keys are not shown.
      if (!entry) continue;
      entry.accountDisabled = c.accountDisabled;
      entry.botDisabled = c.botDisabled;
    }

    const list = Array.from(users.values()).sort((a, b) => a.email.localeCompare(b.email));
    return NextResponse.json({ users: list });
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json({ error: 'Failed to get users' }, { status: 500 });
  }
}

/** PATCH { email, accountDisabled?, botDisabled? } */
export async function PATCH(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const email = normalizeEmail(body?.email);
    if (!email) {
      return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
    }

    const changes: { accountDisabled?: boolean; botDisabled?: boolean } = {};
    if (typeof body.accountDisabled === 'boolean') changes.accountDisabled = body.accountDisabled;
    if (typeof body.botDisabled === 'boolean') changes.botDisabled = body.botDisabled;
    if (changes.accountDisabled === undefined && changes.botDisabled === undefined) {
      return NextResponse.json(
        { error: 'accountDisabled or botDisabled (boolean) is required' },
        { status: 400 }
      );
    }

    const controls = await setUserControls(email, changes, 'admin');

    // Mirror account state into Supabase Auth. user_controls is the source of
    // truth (server routes and, since migration 009, the browser RLS policies
    // check it), and the ban additionally stops session refresh. A failed ban
    // is reported to the admin instead of being swallowed.
    if (changes.accountDisabled !== undefined) {
      const banError = await syncAuthBan(email, changes.accountDisabled);
      if (banError) {
        console.error('Failed to update auth ban state:', banError);
        return NextResponse.json(
          {
            error: `Saved, but updating the sign-in ban failed (${banError}). Access is still blocked by the app; try again to apply the ban.`,
            email: controls.email,
            accountDisabled: controls.accountDisabled,
            botDisabled: controls.botDisabled,
          },
          { status: 502 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      email: controls.email,
      accountDisabled: controls.accountDisabled,
      botDisabled: controls.botDisabled,
    });
  } catch (error) {
    console.error('Update user controls error:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

/**
 * DELETE { email } -> deletes the Supabase Auth user and their API keys. Task
 * data is kept. The user_controls row is removed too, unless the account is
 * disabled: then it is kept so the person cannot re-register to regain access.
 */
export async function DELETE(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const email = normalizeEmail(body?.email);
    if (!email) {
      return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
    }

    // Revoke bot access first so keys stop working even if a later step fails.
    await deleteApiKeysForUser(email);

    const authUser = await findAuthUserByEmail(email);
    if (authUser) {
      const supabase = createAdminClient();
      const { error } = await supabase.auth.admin.deleteUser(authUser.id);
      if (error) throw new Error(`Failed to delete auth user: ${error.message}`);
    }

    // Keep the controls row of a disabled account so that re-registering with
    // the same email does not lift the block. Otherwise remove it.
    const controls = await getUserControls(email);
    if (!controls.accountDisabled) {
      await deleteUserControls(email);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}
