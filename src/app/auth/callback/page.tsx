'use client';

// Client-side auth callback handler.
// The module-level supabase singleton auto-detects ?code= in the URL
// and exchanges it via PKCE during initialization. We subscribe to
// onAuthStateChange and wait for INITIAL_SESSION (which fires after
// the exchange completes), then redirect accordingly.
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';

function CallbackHandler() {
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // If Supabase already passed an error (e.g. expired link)
    const errorParam = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');
    if (errorParam) {
      // A disabled account is banned in Supabase Auth, so OAuth sign-in is
      // rejected before any session exists. Send it to the disabled page.
      const errorCode = searchParams.get('error_code');
      if (errorCode === 'user_banned' || /banned/i.test(errorDescription ?? '')) {
        window.location.href = '/access-denied?reason=disabled';
        return;
      }
      console.error('[auth/callback] Supabase error:', errorParam, errorDescription);
      const errorUrl = new URL('/auth/auth-code-error', window.location.origin);
      errorUrl.searchParams.set('error', errorParam);
      if (errorDescription) errorUrl.searchParams.set('error_description', errorDescription);
      window.location.href = errorUrl.toString();
      return;
    }

    const next = searchParams.get('next') ?? '/';

    // Subscribe to auth state changes. INITIAL_SESSION fires after the
    // singleton finishes its PKCE code exchange (or after recovering
    // an existing session if no code is present).
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'INITIAL_SESSION') {
        if (!session) {
          window.location.href = '/auth/auth-code-error?error=code_exchange_failed&error_description=Failed+to+establish+session.+The+link+may+have+expired+or+already+been+used.';
          return;
        }

        // Password recovery callback
        if (searchParams.get('type') === 'recovery') {
          window.location.href = '/auth/reset-password';
          return;
        }

        // Check if the OAuth user has an email (GitHub users may have private email)
        if (!session.user.email) {
          const provider = session.user.app_metadata?.provider || 'oauth';
          await supabase.auth.signOut();
          window.location.href = `/access-denied?reason=no-email&provider=${provider}`;
          return;
        }

        // Everyone can sign in; only accounts the administrator disabled are
        // turned away. /api/auth/session reports disabled:true for them; a
        // transient failure (503) is not treated as disabled.
        try {
          const res = await fetch('/api/auth/session');
          const data = await res.json();
          if (data.disabled === true) {
            await supabase.auth.signOut();
            window.location.href = '/access-denied?reason=disabled';
            return;
          }
        } catch {
          // If the session check itself fails, continue and let the app handle it
        }

        // Success — redirect to the target page
        window.location.href = next;
      }
    });

    // Safety timeout in case initialization never completes
    const timeout = setTimeout(() => {
      setError('Authentication is taking too long. Please try again.');
    }, 15000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [searchParams]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <Link href="/" className="text-blue-600 hover:text-blue-700 dark:text-blue-400">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <div className="text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-500 mb-4" />
        <p className="text-sm text-gray-600 dark:text-gray-400">Completing sign in...</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
          <div className="text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-500 mb-4" />
            <p className="text-sm text-gray-600 dark:text-gray-400">Loading...</p>
          </div>
        </div>
      }
    >
      <CallbackHandler />
    </Suspense>
  );
}
