'use client';

import { useSearchParams } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { Suspense } from 'react';

function AuthCodeErrorContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');

  const getMessage = () => {
    // PKCE code verifier error — most common issue with email links
    if (
      errorDescription?.includes('code verifier') ||
      errorDescription?.includes('PKCE')
    ) {
      return 'PKCE code verifier not found in storage. This can happen if the auth flow was initiated in a different browser or device, or if the storage was cleared. For SSR frameworks (Next.js, SvelteKit, etc.), use @supabase/ssr on both the server and client to store the code verifier in cookies.';
    }
    if (errorDescription) {
      return errorDescription;
    }
    switch (error) {
      case 'access_denied':
        return 'Access was denied. The link may have expired or already been used.';
      case 'server_error':
        return 'A server error occurred. Please try again.';
      case 'verification_failed':
        return 'Verification failed. The link may have expired or already been used. Please request a new one.';
      case 'missing_params':
        return 'Invalid verification link. Please request a new one.';
      default:
        return 'Something went wrong while verifying your link. It may have expired or already been used.';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-amber-500 mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Authentication Error
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          {getMessage()}
        </p>
        <div className="space-y-3">
          <a
            href="/"
            className="inline-block w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Back to Home
          </a>
        </div>
      </div>
    </div>
  );
}

export default function AuthCodeErrorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800 text-center">
            <p className="text-gray-600 dark:text-gray-400">Loading...</p>
          </div>
        </div>
      }
    >
      <AuthCodeErrorContent />
    </Suspense>
  );
}
