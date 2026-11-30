import { NextResponse } from 'next/server';
import { verifyPassword, createToken, setAdminCookie, isPasswordChanged } from '@/lib/admin/auth';

export async function POST(request: Request) {
  try {
    const { password } = await request.json();

    if (!password) {
      return NextResponse.json({ error: 'Password required' }, { status: 400 });
    }

    const valid = await verifyPassword(password);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    const token = createToken();
    await setAdminCookie(token);

    return NextResponse.json({
      success: true,
      passwordChanged: isPasswordChanged(),
    });
  } catch (error) {
    console.error('Admin auth error:', error);
    return NextResponse.json({ error: 'Authentication failed' }, { status: 500 });
  }
}
