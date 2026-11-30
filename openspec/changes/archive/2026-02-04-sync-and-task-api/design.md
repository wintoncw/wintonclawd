# Design: Sync and Task API

## Context

The app uses Zustand with localStorage persistence. When authenticated, it syncs with Supabase. Currently:
1. Login calls `setUserId()` → `initializeSync()` → `loadFromSupabase()`
2. `loadFromSupabase()` does `set({ tasks })` which **overwrites** localStorage tasks
3. Bots have no API to create tasks

## Goals / Non-Goals

**Goals:**
- Merge localStorage tasks to Supabase on login (upload before loading)
- Add task creation API for bots
- Fix TypeScript `as any` casts
- Create Supabase tables if needed

**Non-Goals:**
- Conflict resolution (we'll use simple "insert if not exists" logic)
- Offline-first architecture changes
- Real-time collaboration features

## Decisions

### Decision 1: Merge Strategy

On login, before calling `loadFromSupabase()`:
1. Get current localStorage tasks from Zustand state
2. For each task, attempt upsert to Supabase (insert if ID doesn't exist)
3. Then load from Supabase as normal

This ensures localStorage tasks are preserved without complex conflict resolution.

### Decision 2: Task Creation API

Add `POST /api/tasks/route.ts` with:
- API key authentication (same as other bot endpoints)
- Accept: `{ title, description?, priority?, status?, dueDate? }`
- Return: created task with 201 status

### Decision 3: Supabase Table Setup

Create SQL migration for tables matching `database.types.ts`:
- tasks, workers, task_workers, work_history
- Include RLS policies for user isolation

### Decision 4: Fix `as any` Casts

The casts exist because TypeScript doesn't know about certain tables. Update the Supabase client typing or use proper type assertions.
