-- Initial schema for WintonClawd multi-user support

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    display_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in-progress', 'done')),
    priority TEXT NOT NULL DEFAULT 'none' CHECK (priority IN ('none', 'low', 'medium', 'high')),
    due_date TIMESTAMPTZ,
    "order" INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workers table
CREATE TABLE IF NOT EXISTS workers (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    worker_id TEXT NOT NULL,
    worker_name TEXT NOT NULL,
    color TEXT NOT NULL,
    task_ids UUID[] DEFAULT '{}',
    checked_in_at TIMESTAMPTZ DEFAULT NOW(),
    last_heartbeat TIMESTAMPTZ DEFAULT NOW(),
    current_status TEXT,
    is_stale BOOLEAN DEFAULT FALSE,
    UNIQUE(user_id, worker_id)
);

-- Task workers junction table
CREATE TABLE IF NOT EXISTS task_workers (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    task_id UUID REFERENCES tasks ON DELETE CASCADE NOT NULL,
    worker_id UUID REFERENCES workers ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    checked_in_at TIMESTAMPTZ DEFAULT NOW(),
    last_heartbeat TIMESTAMPTZ DEFAULT NOW(),
    status TEXT,
    UNIQUE(task_id, worker_id)
);

-- Work history table
CREATE TABLE IF NOT EXISTS work_history (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('checkin', 'heartbeat', 'complete', 'abandon', 'stale')),
    task_id UUID REFERENCES tasks ON DELETE SET NULL,
    task_title TEXT,
    worker_id TEXT NOT NULL,
    worker_name TEXT NOT NULL,
    message TEXT,
    duration_ms BIGINT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_user_status ON tasks(user_id, status);
CREATE INDEX IF NOT EXISTS idx_workers_user_id ON workers(user_id);
CREATE INDEX IF NOT EXISTS idx_workers_user_worker ON workers(user_id, worker_id);
CREATE INDEX IF NOT EXISTS idx_task_workers_user ON task_workers(user_id);
CREATE INDEX IF NOT EXISTS idx_task_workers_task ON task_workers(task_id);
CREATE INDEX IF NOT EXISTS idx_task_workers_worker ON task_workers(worker_id);
CREATE INDEX IF NOT EXISTS idx_work_history_user ON work_history(user_id);
CREATE INDEX IF NOT EXISTS idx_work_history_created ON work_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_work_history_user_created ON work_history(user_id, created_at DESC);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
    ON profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- RLS Policies for tasks
CREATE POLICY "Users can CRUD own tasks"
    ON tasks FOR ALL
    USING (auth.uid() = user_id);

-- RLS Policies for workers
CREATE POLICY "Users can CRUD own workers"
    ON workers FOR ALL
    USING (auth.uid() = user_id);

-- RLS Policies for task_workers
CREATE POLICY "Users can CRUD own task_workers"
    ON task_workers FOR ALL
    USING (auth.uid() = user_id);

-- RLS Policies for work_history
CREATE POLICY "Users can view own work_history"
    ON work_history FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own work_history"
    ON work_history FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_tasks_updated_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, display_name)
    VALUES (NEW.id, NEW.raw_user_meta_data->>'display_name');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE workers;
ALTER PUBLICATION supabase_realtime ADD TABLE task_workers;
ALTER PUBLICATION supabase_realtime ADD TABLE work_history;
