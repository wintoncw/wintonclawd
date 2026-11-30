# Supabase Backend Implementation Tasks

## Phase 1: Setup & Schema ✅
- [x] Install @supabase/supabase-js dependency
- [x] Create database migration SQL file
- [x] Create Supabase client configuration
- [x] Create auth middleware for Next.js

## Phase 2: Auth Components ✅
- [x] Create AuthModal component (sign in/up)
- [x] Create UserMenu component (account dropdown)
- [x] Create AuthProvider context wrapper
- [x] Update layout.tsx with auth provider

## Phase 3: Store Updates ✅
- [x] Create hybrid sync layer (Supabase + localStorage)
- [x] Update taskStore with Supabase integration
- [x] Add offline detection and pending sync queue
- [x] Implement real-time subscriptions

## Phase 4: API Route Updates ✅
- [x] Update /api/tasks/checkin with auth check
- [x] Update /api/tasks/heartbeat with auth check
- [x] Update /api/tasks/complete with auth check
- [x] Update /api/tasks/abandon with auth check
- [x] Update /api/tasks/status with auth check

## Phase 5: Documentation & Deployment ✅
- [x] Update README with Supabase setup instructions
- [x] Document environment variables
- [x] Add migration deployment guide
- [x] Update decisions.md with design rationale
