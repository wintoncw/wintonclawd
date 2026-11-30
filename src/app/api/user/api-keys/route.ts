import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { isBotDisabled } from '@/lib/access/controls';
import {
  listApiKeysForUser,
  countApiKeysForUser,
  createApiKeyForUser,
  deleteApiKeyById,
  MAX_API_KEYS_PER_USER,
  MAX_API_KEY_NAME_LENGTH,
} from '@/lib/admin/storage';

// Self-service API keys for the signed-in user. Keys are identified by the
// api_keys primary key column `id` (uuid).

/** GET -> { keys: [{ id, name, keyPreview, createdAt, lastUsedAt, disabled }] } */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const keys = await listApiKeysForUser(user.email);
    return NextResponse.json({
      keys: keys.map(({ id, name, keyPreview, createdAt, lastUsedAt, disabled }) => ({
        id,
        name,
        keyPreview,
        createdAt,
        lastUsedAt,
        disabled,
      })),
    });
  } catch (error) {
    console.error('List user API keys error:', error);
    return NextResponse.json({ error: 'Failed to list API keys' }, { status: 500 });
  }
}

/** POST { name } -> 201 { key, id, name, createdAt }. The full key is returned only here. */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const name = typeof body?.name === 'string' ? body.name.trim() : '';

    if (!name) {
      return NextResponse.json({ error: 'Key name is required' }, { status: 400 });
    }
    if (name.length > MAX_API_KEY_NAME_LENGTH) {
      return NextResponse.json(
        { error: `Key name must be ${MAX_API_KEY_NAME_LENGTH} characters or fewer` },
        { status: 400 }
      );
    }

    if (await isBotDisabled(user.email)) {
      return NextResponse.json({ error: 'Bot access disabled' }, { status: 403 });
    }

    const count = await countApiKeysForUser(user.email);
    if (count >= MAX_API_KEYS_PER_USER) {
      return NextResponse.json(
        { error: `You can have at most ${MAX_API_KEYS_PER_USER} API keys. Delete one first.` },
        { status: 400 }
      );
    }

    const created = await createApiKeyForUser(user.email, name);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error('Create user API key error:', error);
    return NextResponse.json({ error: 'Failed to create API key' }, { status: 500 });
  }
}

/**
 * DELETE { id } -> deletes the caller's own key; 404 if it is not theirs,
 * 403 if the admin disabled it.
 */
export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === 'string' ? body.id : '';
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    // A key the admin disabled stays (and keeps counting toward the limit) so the
    // owner cannot get around the disable by deleting it and creating a new one.
    const ownKeys = await listApiKeysForUser(user.email);
    const target = ownKeys.find((k) => k.id === id);
    if (!target) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 });
    }
    if (target.disabled) {
      return NextResponse.json(
        { error: 'This key was disabled by the administrator and cannot be deleted' },
        { status: 403 }
      );
    }

    const deleted = await deleteApiKeyById(id, user.email);
    if (!deleted) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete user API key error:', error);
    return NextResponse.json({ error: 'Failed to delete API key' }, { status: 500 });
  }
}
