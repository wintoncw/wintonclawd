# Design Decisions

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    WintonClawd App                          │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   React UI   │  │  Zustand     │  │  localStorage│      │
│  │  Components  │  │   Store      │  │   Fallback   │      │
│  └──────┬───────┘  └──────┬───────┘  └──────────────┘      │
│         │                 │                                  │
│         └─────────────────┼─────────────────┐               │
│                           │                 │               │
│  ┌────────────────────────▼─────────────────▼──────────┐   │
│  │              Supabase Client (@supabase/supabase-js) │   │
│  └────────────────────────┬─────────────────────────────┘   │
│                           │                                  │
└───────────────────────────┼──────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────────┐
│                      Supabase Platform                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  PostgreSQL  │  │     Auth     │  │   Realtime   │       │
│  │   Database   │  │   (GoTrue)   │  │  (WebSocket) │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

## Database Schema

### Tables

#### profiles
Extends Supabase Auth users with app-specific data.

```sql
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text,
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

#### tasks
User tasks with full CRUD support.

```sql
create table tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo', 'in-progress', 'done')),
  priority text not null default 'none' check (priority in ('none', 'low', 'medium', 'high')),
  due_date timestamptz,
  "order" int not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

#### workers
Active workers/agents checked in by users.

```sql
create table workers (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  worker_id text not null,
  worker_name text not null,
  color text not null,
  task_ids uuid[] default '{}',
  checked_in_at timestamptz default now(),
  last_heartbeat timestamptz default now(),
  current_status text,
  is_stale boolean default false,
  unique(user_id, worker_id)
);
```

#### task_workers
Many-to-many relationship between tasks and workers.

```sql
create table task_workers (
  id uuid default gen_random_uuid() primary key,
  task_id uuid references tasks on delete cascade not null,
  worker_id uuid references workers on delete cascade not null,
  user_id uuid references auth.users on delete cascade not null,
  checked_in_at timestamptz default now(),
  last_heartbeat timestamptz default now(),
  status text,
  unique(task_id, worker_id)
);
```

#### work_history
Audit log of all worker activity.

```sql
create table work_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  type text not null check (type in ('checkin', 'heartbeat', 'complete', 'abandon', 'stale')),
  task_id uuid references tasks on delete set null,
  task_title text,
  worker_id text not null,
  worker_name text not null,
  message text,
  duration_ms bigint,
  created_at timestamptz default now()
);
```

## Row Level Security (RLS)

All tables have RLS enabled with policies ensuring users can only access their own data:

```sql
-- Example RLS policy for tasks
alter table tasks enable row level security;

create policy "Users can only access their own tasks"
  on tasks for all
  using (auth.uid() = user_id);
```

## Data Flow

### Online Mode (Supabase Connected)
1. User actions update Zustand store optimistically
2. Changes are sent to Supabase
3. Real-time subscriptions broadcast to other devices
4. Zustand store updates from subscriptions
5. localStorage syncs as backup

### Offline Mode (Supabase Unavailable)
1. User actions update Zustand store
2. Changes persisted to localStorage
3. "Pending sync" flag set on modified items
4. When reconnected, sync pending changes to Supabase

### Sync Strategy
- **Tasks**: Full sync on login, real-time updates thereafter
- **Workers**: Sync on check-in/heartbeat, real-time for status
- **Work History**: Append-only, sync on write

## Authentication Flow

1. User visits app → Check for existing session
2. No session → Show AuthModal
3. Sign in/up → Supabase Auth returns JWT
4. JWT stored in cookie (httpOnly, secure)
5. Middleware validates JWT on API routes
6. Real-time connections use same JWT

## Security Considerations

- All API routes require authentication
- RLS policies enforce data isolation at database level
- Service role key only used in server contexts
- Client-side Supabase client uses anon key with RLS
- localStorage data encrypted at rest (optional enhancement)
