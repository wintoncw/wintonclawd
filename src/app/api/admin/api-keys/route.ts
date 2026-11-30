import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin/auth';
import { listAllApiKeys, setApiKeyDisabled, deleteApiKeyById } from '@/lib/admin/storage';

// Admin monitoring of every user's API keys. The admin can disable/enable or
// delete a key but cannot create one (users create their own keys).
// Keys are identified by the api_keys primary key column `id` (uuid).

/** GET -> { keys: [{ id, userEmail, name, keyPreview, createdAt, lastUsedAt, disabled }] } */
export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const keys = await listAllApiKeys();
    return NextResponse.json({ keys });
  } catch (error) {
    console.error('Get API keys error:', error);
    return NextResponse.json({ error: 'Failed to get API keys' }, { status: 500 });
  }
}

/** PATCH { id, disabled } */
export async function PATCH(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === 'string' ? body.id : '';
    if (!id || typeof body?.disabled !== 'boolean') {
      return NextResponse.json({ error: 'id and disabled (boolean) are required' }, { status: 400 });
    }

    const updated = await setApiKeyDisabled(id, body.disabled);
    if (!updated) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update API key error:', error);
    return NextResponse.json({ error: 'Failed to update API key' }, { status: 500 });
  }
}

/** DELETE { id } */
export async function DELETE(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === 'string' ? body.id : '';
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const deleted = await deleteApiKeyById(id);
    if (!deleted) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete API key error:', error);
    return NextResponse.json({ error: 'Failed to delete API key' }, { status: 500 });
  }
}
