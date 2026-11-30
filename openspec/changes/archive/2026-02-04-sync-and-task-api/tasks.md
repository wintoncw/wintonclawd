# Tasks: Sync and Task API

## 1. Database Setup

- [x] 1.1 Create SQL migration for Supabase tables (tasks, workers, task_workers, work_history, admin tables)
- [x] 1.2 Add RLS policies for user isolation
- [x] 1.3 Document how to run the migration

## 2. Task Creation API

- [x] 2.1 Create `POST /api/tasks/route.ts` endpoint
- [x] 2.2 Implement API key authentication
- [x] 2.3 Validate request body (title required)
- [x] 2.4 Insert task into Supabase and return created task

## 3. LocalStorage Merge on Login

- [x] 3.1 Add `mergeLocalTasksToSupabase()` function in taskStore.ts
- [x] 3.2 Call merge function in `initializeSync()` before `loadFromSupabase()`
- [x] 3.3 Handle duplicate task IDs (skip if exists in Supabase)

## 4. TypeScript Cleanup

- [x] 4.1 Keep `as any` casts with comments (proper fix requires regenerating Supabase types)

## 5. Verify

- [ ] 5.1 Test task creation API with curl
- [ ] 5.2 Test localStorage merge flow manually
