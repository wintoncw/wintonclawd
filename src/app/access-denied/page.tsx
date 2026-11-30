'use client';

import Link from 'next/link';
import { ShieldX, Mail } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function AccessDeniedContent() {
  const searchParams = useSearchParams();
  const reason = searchParams.get('reason');
  const provider = searchParams.get('provider');

  const isNoEmail = reason === 'no-email';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <div className="text-center max-w-md">
        {isNoEmail ? (
          <Mail className="mx-auto h-16 w-16 text-amber-500 mb-4" />
        ) : (
          <ShieldX className="mx-auto h-16 w-16 text-red-500 mb-4" />
        )}
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          {isNoEmail ? 'Email Required' : 'Account Disabled'}
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          {isNoEmail ? (
            <>
              Your {provider === 'github' ? 'GitHub' : 'OAuth'} account does not have a public email address.
              This app requires an email to identify your account.
              {provider === 'github' && (
                <>
                  <br /><br />
                  To fix this, go to <strong>GitHub → Settings → Emails</strong> and uncheck
                  {' '}&quot;Keep my email addresses private&quot;, or set a public email in your profile.
                  Then try logging in again.
                </>
              )}
            </>
          ) : (
            <>
              Your account has been disabled by the administrator, so you cannot sign in or use the API.
              <br /><br />
              If you think this is a mistake, contact the administrator to have it re-enabled.
            </>
          )}
        </p>
        <Link
          href="/"
          className="inline-block rounded-md bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default function AccessDeniedPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
        <div className="text-center">
          <ShieldX className="mx-auto h-16 w-16 text-red-500 mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    }>
      <AccessDeniedContent />
    </Suspense>
  );
}
