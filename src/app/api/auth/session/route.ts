import { NextResponse } from 'next/server';
import { getSessionState } from '@/lib/auth/session';

/**
 * GET -> one of
 *   200 { authenticated: true, email, id }
 *   200 { authenticated: false }                  not signed in
 *   200 { authenticated: false, disabled: true }  the admin disabled the account
 *   503 { authenticated: false, error }           controls could not be read (retry)
 */
export async function GET() {
  try {
    const state = await getSessionState();

    switch (state.status) {
      case 'authenticated':
        return NextResponse.json({
          authenticated: true,
          email: state.user.email,
          id: state.user.id,
        });
      case 'disabled':
        return NextResponse.json({ authenticated: false, disabled: true });
      case 'unavailable':
        return NextResponse.json(
          { authenticated: false, error: 'Session check unavailable' },
          { status: 503 }
        );
      default:
        return NextResponse.json({ authenticated: false });
    }
  } catch (error) {
    console.error('Session check error:', error);
    return NextResponse.json(
      { authenticated: false, error: 'Session check unavailable' },
      { status: 503 }
    );
  }
}
