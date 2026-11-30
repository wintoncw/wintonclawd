import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
    }

    const supabase = await createClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl}/auth/callback?type=recovery`,
    });

    // Always return success to prevent email enumeration
    return NextResponse.json({ success: true, message: 'Check your email for a reset link' });
  } catch (error) {
    console.error('Password reset error:', error);
    return NextResponse.json({ error: 'Password reset failed' }, { status: 500 });
  }
}
