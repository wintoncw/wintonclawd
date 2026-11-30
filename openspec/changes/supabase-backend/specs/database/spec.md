# Spec: database

## Purpose
PostgreSQL database schema for multi-user task management with RLS for security.

## Schema

### profiles
```sql
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text,
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- RLS Policies
alter table profiles enable row level security;

create policy "Users can view own profile"
  on profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on profiles for update
  using (auth.uid() = id);
```

### tasks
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

-- Indexes
create index idx_tasks_user_id on tasks(user_id);
create index idx_tasks_status on tasks(status);
create index idx_tasks_user_status on tasks(user_id, status);

-- RLS Policies
alter table tasks enable row level security;

create policy "Users can CRUD own tasks"
  on tasks for all
  using (auth.uid() = user_id);
```

### workers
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

-- Indexes
create index idx_workers_user_id on workers(user_id);
create index idx_workers_user_worker on workers(user_id, worker_id);

-- RLS Policies
alter table workers enable row level security;

create policy "Users can CRUD own workers"
  on workers for all
  using (auth.uid() = user_id);
```

### task_workers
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

-- Indexes
create index idx_task_workers_user on task_workers(user_id);
create index idx_task_workers_task on task_workers(task_id);
create index idx_task_workers_worker on task_workers(worker_id);

-- RLS Policies
alter table task_workers enable row level security;

create policy "Users can CRUD own task_workers"
  on task_workers for all
  using (auth.uid() = user_id);
```

### work_history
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

-- Indexes
create index idx_work_history_user on work_history(user_id);
create index idx_work_history_created on work_history(created_at desc);
create index idx_work_history_user_created on work_history(user_id, created_at desc);

-- RLS Policies
alter table work_history enable row level security;

create policy "Users can view own work_history"
  on work_history for select
  using (auth.uid() = user_id);

create policy "Users can insert own work_history"
  on work_history for insert
  with check (auth.uid() = user_id);
```

## Triggers

### Update timestamps
```sql
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger tasks_updated_at
  before update on tasks
  for each row execute function update_updated_at();

create trigger profiles_updated_at
  before update on profiles
  for each row execute function update_updated_at();
```

## Migrations

Migration file: `supabase/migrations/001_initial_schema.sql`
