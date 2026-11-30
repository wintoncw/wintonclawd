# Proposal: Sync and Task API

## Why

When users log in, their localStorage tasks are lost because `loadFromSupabase()` overwrites local state instead of merging. This breaks the expected UX where users can create tasks offline/unauthenticated and have them sync when they log in. Additionally, bots cannot create tasks via API—they can only pick up existing tasks.

The Supabase database also needs the task-related tables created.

## What Changes

- Create Supabase tables for tasks, workers, task_workers, work_history (if not exists)
- Add merge logic to upload localStorage tasks to Supabase before loading remote data on login
- Add task creation API endpoint (`POST /api/tasks`) for bots
- Fix TypeScript `as any` casts in storage.ts

## Capabilities

### New Capabilities
- `task-api-create`: Bots can create tasks via API
- `localStorage-merge`: localStorage tasks are merged to Supabase on login

### Modified Capabilities
- `login-sync`: Login now merges local tasks before loading from Supabase

## Impact

- `supabase/migrations/`: SQL migration for task tables
- `src/stores/taskStore.ts`: Add merge logic in `initializeSync()`
- `src/lib/admin/storage.ts`: Remove `as any` casts
- `src/app/api/tasks/route.ts`: New endpoint for task creation
