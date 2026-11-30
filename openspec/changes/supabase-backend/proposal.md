## Why

WintonClawd currently only supports single-user local storage. To enable multi-user collaboration, real-time sync across devices, and data persistence, we need a backend. Supabase provides an excellent solution with PostgreSQL, Auth, and Real-time subscriptions out of the box.

## What Changes

- Add Supabase Auth for user authentication (email/password, OAuth)
- Create PostgreSQL database schema for tasks, workers, work_history, and profiles
- Implement Row Level Security (RLS) for user data isolation
- Add real-time subscriptions for live sync across devices
- Maintain localStorage fallback for offline support
- Update all API routes to require authentication
- Add Auth UI components (sign in, sign up, password reset)

## Capabilities

### New Capabilities
- `supabase-auth`: User authentication with email/password and OAuth providers
- `realtime-sync`: Live sync of tasks, workers, and work history across devices
- `multi-user`: User accounts with isolated data via RLS policies
- `offline-support`: localStorage fallback when offline, sync when reconnected
- `user-profiles`: Extended user profile data (display name, preferences)

### Modified Capabilities
- `task-management`: Now requires auth, syncs to Supabase
- `task-api`: All endpoints require valid JWT token
- `worker-tracking`: Workers associated with users, synced via Supabase
- `work-history`: Persisted to PostgreSQL with user isolation

## Impact

- **New Dependencies**: @supabase/supabase-js
- **New Files**: 
  - `src/lib/supabase/client.ts` - Supabase client initialization
  - `src/lib/supabase/middleware.ts` - Auth middleware for Next.js
  - `src/components/auth/AuthModal.tsx` - Sign in/up UI
  - `src/components/auth/UserMenu.tsx` - User account menu
  - `supabase/migrations/001_initial_schema.sql` - Database schema
- **Modified Files**:
  - `src/stores/taskStore.ts` - Add Supabase sync with localStorage fallback
  - All API routes - Add auth checks
  - `src/app/layout.tsx` - Add auth provider wrapper
- **Environment Variables**: 
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
