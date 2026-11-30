## 1. Supabase Auth Setup & Database Migration

- [ ] 1.1 Enable Email/Password auth provider in Supabase dashboard and configure email templates (verification, password reset) *(manual — see oauth-setup-guide.md)*
- [ ] 1.2 Enable GitHub OAuth provider in Supabase dashboard (create GitHub OAuth App, add client ID/secret) *(manual — see oauth-setup-guide.md)*
- [ ] 1.3 Enable Google OAuth provider in Supabase dashboard (create Google OAuth credentials, add client ID/secret) *(manual — see oauth-setup-guide.md)*
- [x] 1.4 Create `bot_access_grants` table in Supabase (columns: id, user_id, granted_by, granted_at)
- [x] 1.5 Create `api_usage_log` table in Supabase (columns: id, user_id, endpoint, method, status_code, timestamp)
- [x] 1.6 Add new environment variables to `.env.local` for OAuth redirect URL (`NEXT_PUBLIC_SITE_URL`)

## 2. Backend Auth Migration (Custom JWT → Supabase Auth)

- [x] 2.1 Update `src/lib/supabase/server.ts` to support Supabase Auth session handling with cookies
- [x] 2.2 Replace `src/lib/auth/session.ts` — remove custom JWT logic, implement helpers using Supabase Auth (`getUser`, `requireUser`)
- [x] 2.3 Rewrite `src/app/api/auth/login/route.ts` — use `supabase.auth.signInWithPassword()` instead of allowlist-only login
- [x] 2.4 Create `src/app/api/auth/signup/route.ts` — call `supabase.auth.signUp()` with email + password
- [x] 2.5 Rewrite `src/app/api/auth/session/route.ts` — use `supabase.auth.getUser()` and check allowlist
- [x] 2.6 Rewrite `src/app/api/auth/logout/route.ts` — call `supabase.auth.signOut()`
- [x] 2.7 Create `src/app/api/auth/reset-password/route.ts` — call `supabase.auth.resetPasswordForEmail()`
- [x] 2.8 Create `src/app/api/auth/update-password/route.ts` — call `supabase.auth.updateUser({ password })`
- [x] 2.9 Create `src/app/auth/callback/route.ts` — handle Supabase Auth callback for email verification, password reset, and OAuth redirects
- [x] 2.10 Add allowlist check middleware — after Supabase Auth verifies user, check `allowed_users` table (empty = allow all)

## 3. Frontend Auth UI Overhaul

- [x] 3.1 Replace `src/components/auth/AuthModal.tsx` with tabbed sign-in/sign-up form (email + password fields, form validation)
- [x] 3.2 Add "Forgot password?" link and reset password form to auth modal
- [x] 3.3 Add GitHub and Google OAuth buttons to auth modal
- [x] 3.4 Add post-sign-up "Check your email to verify your account" state
- [x] 3.5 Add password reset confirmation page (enter new password after clicking reset link)
- [x] 3.6 Update `src/components/auth/AuthProvider.tsx` to use Supabase Auth session (`supabase.auth.getUser()` / `onAuthStateChange`)
- [x] 3.7 Update `src/components/auth/UserMenu.tsx` to use Supabase Auth sign-out
- [x] 3.8 Update access-denied page to show appropriate message for registered-but-not-allowlisted users

## 4. Bot Access Control

- [x] 4.1 Create `src/app/api/admin/bot-access/route.ts` — GET (list grants), POST (grant access), DELETE (revoke access + delete user's API keys)
- [x] 4.2 Add bot access check to `src/lib/api/auth.ts` — `authenticateRequest` must verify `bot_access_grants` record exists for the API key's user
- [x] 4.3 Create `src/app/api/auth/bot-access/route.ts` — GET endpoint for current user to check if they have bot access
- [x] 4.4 Add admin UI component for bot access management (list users, grant/revoke toggle) in admin dashboard
- [x] 4.5 Add conditional rendering of API key button in frontend — only show if user has `bot_access_grants` record
- [x] 4.6 Create API key display component for users with bot access (show key, copy button)

## 5. API Usage Logging & Admin Dashboard

- [x] 5.1 Create usage logging middleware for bot API routes — insert row into `api_usage_log` on every request
- [x] 5.2 Create `src/app/api/admin/usage/route.ts` — GET endpoint returning per-user usage summary (total requests, per-endpoint counts, last active)
- [x] 5.3 Create `src/app/api/admin/usage/[userId]/route.ts` — GET endpoint returning detailed request log for a specific user (paginated)
- [x] 5.4 Add "Usage" tab to admin dashboard with per-user summary table
- [x] 5.5 Add date range filter to usage dashboard
- [x] 5.6 Add user detail view (click row → see recent requests with endpoint, method, status, timestamp)

## 6. Cleanup & Testing

- [x] 6.1 Remove old custom JWT auth code (`createUserToken`, `verifyUserToken`, `setUserCookie`, `clearUserCookie` from session.ts)
- [x] 6.2 Update `src/lib/supabase/database.types.ts` with new table types (`bot_access_grants`, `api_usage_log`)
- [x] 6.3 Update task API routes to use new Supabase Auth user ID instead of email-based user identification
- [ ] 6.4 Test sign-up → email verification → sign-in flow end-to-end
- [ ] 6.5 Test forgot password → reset email → set new password flow
- [ ] 6.6 Test GitHub OAuth sign-in flow
- [ ] 6.7 Test Google OAuth sign-in flow
- [ ] 6.8 Test bot access grant/revoke and API key visibility
- [ ] 6.9 Test API usage logging and admin dashboard display
- [ ] 6.10 Verify allowlist enforcement for both email/password and OAuth users
