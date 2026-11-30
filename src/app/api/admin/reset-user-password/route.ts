import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated();
    if (!authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { email } = await request.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const adminClient = createAdminClient();

    const { error } = await adminClient.auth.admin.generateLink({
      type: 'recovery',
      email,
    });

    if (error) {
      console.error('Reset password error:', error);
      return NextResponse.json(
        { error: error.message || 'Failed to generate recovery link' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Reset password error:', error);
    const message = error instanceof Error ? error.message : 'Failed to reset password';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
