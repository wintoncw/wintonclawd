## Context

The app currently uses a custom email-only login: if an email is in the admin-managed allowlist, the user gets a JWT session cookie — no password, no verification. Auth logic lives in `src/lib/auth/session.ts` (custom JWT creation/validation), `src/lib/admin/storage.ts` (allowlist + API key CRUD via Supabase), and `src/components/auth/AuthModal.tsx` (email input form). Supabase is used only as a database — not for authentication.

Bot API keys (`wc_` prefix + hex) are stored in a Supabase `api_keys` table, each tied to a user email. Currently any logged-in user can see API key UI regardless of admin intent. There is no usage tracking.

**Constraints:**
- Supabase is already the data layer — leveraging Supabase Auth avoids adding another service
- Existing users must re-register (breaking change accepted by stakeholder)
- Admin auth (separate password-based admin panel) remains unchanged
- The app is a personal/small-team Kanban board, not enterprise-scale

## Goals / Non-Goals

**Goals:**
- Secure user authentication with email + password, email verification, and password reset
- OAuth login via GitHub and Google as convenient alternatives
- Admin-controlled bot API access — users only see API key UI if explicitly granted
- Per-user API usage tracking visible to admin
- Migrate user auth from custom JWT to Supabase Auth while keeping admin auth separate

**Non-Goals:**
- MFA / two-factor authentication (can be added later via Supabase Auth)
- Role-based access control beyond admin vs. user vs. bot-access
- Rate limiting or throttling of bot API requests
- Migrating admin authentication to Supabase Auth (stays as-is)
- Self-service API key creation by users (admin creates keys as today)

## Decisions

### 1. Use Supabase Auth instead of custom JWT for user auth

**Choice:** Replace custom `session.ts` JWT logic with Supabase Auth (email/password + OAuth providers).

**Rationale:** Supabase Auth provides email verification, password reset, OAuth, and session management out of the box. We already use Supabase for data — adding Auth requires zero new infrastructure. The custom JWT approach duplicates what Supabase Auth handles natively with better security (automatic token refresh, secure session handling).

**Alternative considered:** Keep custom JWT and add password hashing + email sending manually. Rejected — would require setting up an email service (e.g., Resend, SendGrid) and implementing verification/reset flows from scratch.

### 2. Supabase Auth email provider for verification and password reset

**Choice:** Use Supabase's built-in email service (or configure a custom SMTP provider in Supabase dashboard) for sending verification and password reset emails.

**Rationale:** Supabase Auth handles email templates, token generation, and link expiration. For a small-team app, the built-in Supabase email (rate-limited) is sufficient. Custom SMTP can be configured later without code changes.

**Alternative considered:** Third-party email service (Resend, SendGrid) integrated at the app level. Rejected — unnecessary complexity when Supabase handles it natively.

### 3. OAuth via Supabase Auth providers (GitHub + Google)

**Choice:** Configure GitHub and Google as OAuth providers in Supabase Auth dashboard. Use `supabase.auth.signInWithOAuth()` on the frontend.

**Rationale:** Supabase Auth supports both providers natively. OAuth users are created in the same `auth.users` table, so they work seamlessly with the rest of the system. No custom OAuth callback handling needed beyond the Supabase redirect flow.

**Alternative considered:** Implement OAuth manually using NextAuth.js. Rejected — adds a dependency and splits auth between two systems.

### 4. Bot access control via `bot_access_grants` table

**Choice:** New Supabase table `bot_access_grants` with columns: `id`, `user_id` (references auth.users), `granted_by` (admin), `granted_at`. Admin toggles bot access per user. Frontend checks this grant before showing API key UI.

**Rationale:** Simple boolean grant model. A dedicated table (vs. a flag on users) allows audit trail of who granted access and when. API key creation already requires admin action — this adds a prerequisite step.

**Alternative considered:** Add a `bot_access` boolean column to a users table. Rejected — less auditable, and we don't have a custom users table (Supabase Auth manages `auth.users`).

### 5. API usage logging via `api_usage_log` table

**Choice:** New Supabase table `api_usage_log` with columns: `id`, `user_id`, `endpoint`, `method`, `status_code`, `timestamp`. Every bot API request inserts a row. Admin dashboard aggregates with SQL queries.

**Rationale:** Simple append-only log. Supabase handles storage. For a small-team app, per-request logging is feasible without performance concerns. Admin dashboard reads aggregated counts.

**Alternative considered:** In-memory counters with periodic flush. Rejected — loses data on restart and adds complexity.

### 6. Auth flow architecture

**Choice:**
- **Sign-up:** `supabase.auth.signUp({ email, password })` → Supabase sends verification email → user clicks link → verified
- **Sign-in:** `supabase.auth.signInWithPassword({ email, password })` → only succeeds if email is verified
- **OAuth:** `supabase.auth.signInWithOAuth({ provider })` → redirect to GitHub/Google → callback → session created
- **Password reset:** `supabase.auth.resetPasswordForEmail(email)` → email with reset link → user sets new password
- **Session:** Supabase Auth manages sessions via cookies (using `@supabase/ssr`). The existing `createServerClient`/`createBrowserClient` in `src/lib/supabase/` already support this — just needs auth cookie handling enabled.

**Rationale:** This is the standard Supabase Auth flow. The `@supabase/ssr` package we already use supports server-side session validation.

### 7. Keep allowlist as secondary gate

**Choice:** After Supabase Auth verifies the user, the app still checks the `allowed_users` table. If the allowlist is empty, all verified users are allowed (current behavior). If populated, only listed emails can access the board.

**Rationale:** Preserves the admin's ability to restrict access to specific people. A user can register and verify their email, but won't see the board unless they're on the allowlist (or the list is empty). This is a defense-in-depth layer.

### 8. Frontend auth UI overhaul

**Choice:** Replace `AuthModal.tsx` with a full auth page/modal supporting:
- Sign-in tab (email + password)
- Sign-up tab (email + password)
- "Forgot password?" link → reset form
- OAuth buttons (GitHub, Google)
- Post-sign-up "check your email" state

**Rationale:** Standard auth UX. Modal keeps the single-page feel.

## Risks / Trade-offs

- **[Breaking change: existing sessions invalidated]** → Accepted. All current users must re-register. Communicate via announcement. Small user base makes this manageable.
- **[Supabase Auth email rate limits]** → Supabase free tier limits emails. Mitigate by configuring custom SMTP in Supabase dashboard if needed.
- **[OAuth provider setup requires external configuration]** → GitHub and Google OAuth apps must be created in their respective developer consoles and configured in Supabase dashboard. Document the setup steps.
- **[API usage log table growth]** → For a small-team app, growth is negligible. Add periodic cleanup or retention policy later if needed.
- **[Allowlist + Supabase Auth dual check adds complexity]** → Worth it for access control. Clear error message when user is registered but not on allowlist.

## Migration Plan

1. **Configure Supabase Auth** — Enable email/password provider, configure email templates, add GitHub + Google OAuth providers in Supabase dashboard
2. **Create new database tables** — `bot_access_grants`, `api_usage_log` via Supabase migrations
3. **Implement new auth flows** — Replace custom JWT with Supabase Auth in backend routes and frontend components
4. **Add bot access control** — Admin UI for granting access, conditional API key button, backend check on bot API routes
5. **Add usage logging** — Middleware on bot API routes to log requests, admin dashboard to display
6. **Test end-to-end** — Sign-up, verification, sign-in, OAuth, password reset, bot access, usage tracking
7. **Deploy** — Existing sessions will be invalidated; users must re-register

**Rollback:** Revert code to previous commit. Custom JWT sessions are cookie-based and independent of Supabase Auth, so reverting code restores the old flow.

## Open Questions

- Should users who sign up via OAuth (GitHub/Google) bypass the allowlist, or still be subject to it?
- Should the admin be notified when a new user registers (e.g., email notification)?
- What retention period (if any) for `api_usage_log` entries?
