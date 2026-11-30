import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isAccountDisabled } from '@/lib/access/controls';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
    }

    if (!password) {
      return NextResponse.json({ error: 'Password required' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // Disabled accounts are also banned in Supabase Auth (see PATCH /api/admin/users)
      if (error.code === 'user_banned' || /banned/i.test(error.message)) {
        return NextResponse.json({ error: 'Account disabled' }, { status: 403 });
      }
      if (error.message.includes('Email not confirmed')) {
        return NextResponse.json({ error: 'Please verify your email before signing in' }, { status: 401 });
      }
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    // No allowlist: any registered user may sign in unless the admin disabled the account
    if (await isAccountDisabled(data.user.email!)) {
      await supabase.auth.signOut();
      return NextResponse.json({ error: 'Account disabled' }, { status: 403 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
