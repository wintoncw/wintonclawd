-- Fix user_id type: change from UUID (auth.users) to TEXT (email)
-- This aligns with the app's email-based allowlist auth system

-- Drop existing tables if they exist (for fresh setup)
-- If you have data, backup first!
DROP TABLE IF EXISTS task_workers CASCADE;
DROP TABLE IF EXISTS work_history CASCADE;
DROP TABLE IF EXISTS workers CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;

-- Recreate tasks table with TEXT user_id
CREATE TABLE tasks (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL,  -- email address, not UUID
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in-progress', 'done')),
    priority TEXT NOT NULL DEFAULT 'none' CHECK (priority IN ('none', 'low', 'medium', 'high')),
    due_date TIMESTAMPTZ,
    "order" INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Recreate workers table with TEXT user_id
CREATE TABLE workers (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL,  -- email address
    worker_id TEXT NOT NULL,
    worker_name TEXT NOT NULL,
    color TEXT NOT NULL,
    task_ids TEXT[] DEFAULT '{}',
    checked_in_at TIMESTAMPTZ DEFAULT NOW(),
    last_heartbeat TIMESTAMPTZ DEFAULT NOW(),
    current_status TEXT,
    is_stale BOOLEAN DEFAULT FALSE,
    UNIQUE(user_id, worker_id)
);

-- Recreate task_workers junction table
CREATE TABLE task_workers (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
    worker_id TEXT REFERENCES workers(id) ON DELETE CASCADE NOT NULL,
    user_id TEXT NOT NULL,  -- email address
    checked_in_at TIMESTAMPTZ DEFAULT NOW(),
    last_heartbeat TIMESTAMPTZ DEFAULT NOW(),
    status TEXT,
    UNIQUE(task_id, worker_id)
);

-- Recreate work_history table
CREATE TABLE work_history (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL,  -- email address
    type TEXT NOT NULL CHECK (type IN ('checkin', 'heartbeat', 'complete', 'abandon', 'stale')),
    task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
    task_title TEXT,
    worker_id TEXT NOT NULL,
    worker_name TEXT NOT NULL,
    message TEXT,
    duration_ms BIGINT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_user_status ON tasks(user_id, status);
CREATE INDEX idx_workers_user_id ON workers(user_id);
CREATE INDEX idx_workers_user_worker ON workers(user_id, worker_id);
CREATE INDEX idx_task_workers_user ON task_workers(user_id);
CREATE INDEX idx_task_workers_task ON task_workers(task_id);
CREATE INDEX idx_task_workers_worker ON task_workers(worker_id);
CREATE INDEX idx_work_history_user ON work_history(user_id);
CREATE INDEX idx_work_history_created ON work_history(created_at DESC);
CREATE INDEX idx_work_history_user_created ON work_history(user_id, created_at DESC);

-- Enable RLS
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_history ENABLE ROW LEVEL SECURITY;

-- Permissive RLS policies (auth handled at API level via API keys)
CREATE POLICY "Allow all operations on tasks" ON tasks
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on workers" ON workers
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on task_workers" ON task_workers
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on work_history" ON work_history
    FOR ALL USING (true) WITH CHECK (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for updated_at on tasks
DROP TRIGGER IF EXISTS update_tasks_updated_at ON tasks;
CREATE TRIGGER update_tasks_updated_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE workers;
ALTER PUBLICATION supabase_realtime ADD TABLE task_workers;
ALTER PUBLICATION supabase_realtime ADD TABLE work_history;
