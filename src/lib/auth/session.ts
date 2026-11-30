import { createClient } from '@/lib/supabase/server';
import { isAccountDisabled } from '@/lib/access/controls';

export interface UserPayload {
  email: string;
  id: string;
}

export type SessionState =
  | { status: 'authenticated'; user: UserPayload }
  | { status: 'none' } // not signed in
  | { status: 'disabled' } // signed in, but the admin disabled the account
  | { status: 'unavailable' }; // user_controls could not be read

/**
 * Resolve the Supabase Auth session and the account's admin controls,
 * distinguishing "disabled" from a transient failure to read the controls.
 */
export async function getSessionState(): Promise<SessionState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || !user.email) return { status: 'none' };

  try {
    if (await isAccountDisabled(user.email)) return { status: 'disabled' };
  } catch (error) {
    console.error('getSessionState: failed to read user controls:', error);
    return { status: 'unavailable' };
  }

  return { status: 'authenticated', user: { email: user.email, id: user.id } };
}

/**
 * Get the current authenticated user from the Supabase Auth session.
 * Any signed-up user is allowed; returns null when the admin disabled the
 * account (or when the controls cannot be read, failing closed).
 */
export async function getCurrentUser(): Promise<UserPayload | null> {
  const state = await getSessionState();
  return state.status === 'authenticated' ? state.user : null;
}

/**
 * Require an authenticated, enabled user. Throws if not authenticated.
 */
export async function requireUser(): Promise<UserPayload> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('Not authenticated');
  }
  return user;
}
