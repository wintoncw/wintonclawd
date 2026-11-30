import { NextRequest } from 'next/server';
import { findApiKey, touchApiKey } from '@/lib/admin/storage';
import { getUserControls } from '@/lib/access/controls';
import { getCurrentUser } from '@/lib/auth/session';

export interface ApiAuthResult {
  success: boolean;
  userId?: string;
  error?: string;
  statusCode?: number;
}

/**
 * Authenticate a bot API request using the X-API-Key header.
 *   401 - missing or unknown key
 *   403 - key disabled, owner account disabled, or owner's bot access disabled
 * On success returns the key owner's email as userId and records last_used_at.
 */
export async function authenticateRequest(request: NextRequest): Promise<ApiAuthResult> {
  const apiKey = request.headers.get('X-API-Key');

  if (!apiKey) {
    return { success: false, error: 'Missing X-API-Key header', statusCode: 401 };
  }

  const row = await findApiKey(apiKey);
  if (!row) {
    return { success: false, error: 'Invalid API key', statusCode: 401 };
  }

  if (row.disabled) {
    return { success: false, error: 'API key disabled', statusCode: 403 };
  }

  let controls;
  try {
    controls = await getUserControls(row.user_id);
  } catch (error) {
    console.error('API auth: failed to read user controls:', error);
    return { success: false, error: 'Authentication unavailable', statusCode: 503 };
  }

  if (controls.accountDisabled) {
    return { success: false, error: 'Account disabled', statusCode: 403 };
  }
  if (controls.botDisabled) {
    return { success: false, error: 'Bot access disabled', statusCode: 403 };
  }

  // Fire-and-forget; touchApiKey never throws.
  void touchApiKey(row.id);

  return { success: true, userId: row.user_id.toLowerCase() };
}

export type ApiOrSessionAuth =
  | { ok: true; userId: string }
  | { ok: false; error: string; statusCode: number };

/**
 * For endpoints used by both bots (X-API-Key) and the signed-in browser.
 * A valid key wins. A key that exists but is blocked (403 disabled, 503
 * controls unavailable) returns that error instead of falling back to the
 * session, so bots see the real reason. Otherwise falls back to the session
 * and returns 401 Unauthorized when there is none.
 */
export async function authenticateApiOrSession(request: NextRequest): Promise<ApiOrSessionAuth> {
  const apiAuth = await authenticateRequest(request);
  if (apiAuth.success) {
    return { ok: true, userId: apiAuth.userId! };
  }
  if (request.headers.get('X-API-Key') && apiAuth.statusCode && apiAuth.statusCode !== 401) {
    return { ok: false, error: apiAuth.error || 'Forbidden', statusCode: apiAuth.statusCode };
  }
  const user = await getCurrentUser();
  if (user?.email) return { ok: true, userId: user.email };
  return { ok: false, error: 'Unauthorized', statusCode: 401 };
}
