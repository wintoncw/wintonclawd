import { type EmailOtpType } from '@supabase/supabase-js';
import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Server-side route handler for email verification links.
// Uses verifyOtp with token_hash — no PKCE code_verifier needed.
// This handles: signup confirmation, password recovery, magic links, email change.
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const next = searchParams.get('next') ?? '/';

  if (token_hash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });

    if (!error) {
      // Password recovery: redirect to reset password page
      if (type === 'recovery') {
        return NextResponse.redirect(new URL('/auth/reset-password', request.url));
      }

      // All other types (signup, magiclink, email_change): redirect to next or home
      return NextResponse.redirect(new URL(next, request.url));
    }

    // Verification failed — redirect to error page with details
    const errorUrl = new URL('/auth/auth-code-error', request.url);
    errorUrl.searchParams.set('error', 'verification_failed');
    errorUrl.searchParams.set('error_description', error.message);
    return NextResponse.redirect(errorUrl);
  }

  // Missing token_hash or type
  const errorUrl = new URL('/auth/auth-code-error', request.url);
  errorUrl.searchParams.set('error', 'missing_params');
  errorUrl.searchParams.set(
    'error_description',
    'Invalid verification link. Please request a new one.'
  );
  return NextResponse.redirect(errorUrl);
}
