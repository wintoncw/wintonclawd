## Why

The current email-only login (no password) is a security risk — anyone who guesses or knows a user's email can access their tasks. There is no email verification, password protection, or OAuth alternative. Additionally, bot API keys are visible to all logged-in users regardless of whether admin has granted them bot access, and there is no visibility into per-user API usage.

## What Changes

- **BREAKING**: Replace email-only login with full sign-up/sign-in requiring email + password
- Add email verification flow — new users must confirm their email before first sign-in
- Add forgot password / password reset via email
- Add OAuth sign-in via GitHub and Google as alternative login methods
- **BREAKING**: Remove the current "email allowlist = instant login" model; users must register and verify
- Add admin-controlled bot access — admin grants individual users permission to use the bot API
- Hide the "View API Key" button from users who have not been granted bot access by admin
- Add admin usage dashboard showing per-user bot API usage summary (request counts, last active, etc.)

## Capabilities

### New Capabilities
- `user-registration`: Email + password sign-up with email verification (confirmation email flow)
- `password-auth`: Password-based sign-in, forgot password, and password reset via email
- `oauth-login`: GitHub and Google OAuth sign-in as alternative authentication methods
- `bot-access-control`: Admin grants/revokes per-user bot API access; API key UI hidden for non-granted users
- `admin-usage-dashboard`: Admin view showing per-user bot API usage summary (request counts, endpoints hit, last active timestamp)

### Modified Capabilities
- _(none — no existing openspec specs to modify)_

## Impact

- **Auth flow**: Complete replacement of `src/lib/auth/session.ts`, `src/components/auth/AuthModal.tsx`, and login/session API routes
- **Supabase**: Will leverage Supabase Auth (instead of custom JWT) for user registration, email verification, password reset, and OAuth providers. New tables needed for bot access grants and API usage logging.
- **Admin panel**: New "Bot Access" management section and "Usage" dashboard tab in `/admin`
- **API routes**: All bot API endpoints (`/api/tasks/*`) must check bot access permission in addition to API key validation
- **Frontend**: AuthModal replaced with full sign-up/sign-in form; UserMenu updated; API key button conditionally rendered
- **Environment variables**: New env vars needed for OAuth provider credentials (GitHub client ID/secret, Google client ID/secret) and Supabase email settings
- **Database**: New Supabase tables: `bot_access_grants`, `api_usage_log`; migration from custom JWT to Supabase Auth sessions
- **Breaking**: Existing users will need to re-register with a password; existing sessions will be invalidated
