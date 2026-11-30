import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { isBotDisabled } from '@/lib/access/controls';

/** GET /api/user/access -> { email, botDisabled } for the signed-in user. */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const email = user.email.toLowerCase();
    const botDisabled = await isBotDisabled(email);
    return NextResponse.json({ email, botDisabled });
  } catch (error) {
    console.error('User access check error:', error);
    return NextResponse.json({ error: 'Failed to check access' }, { status: 500 });
  }
}
