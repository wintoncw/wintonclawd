-- Migration: lock down RLS
-- Every table was readable/writable with the public anon key: two tables had RLS
-- off, and the rest had `USING (true)` policies with no role restriction.
-- After this migration:
--   * server-only tables have RLS on and no policies (service role only)
--   * task tables allow signed-in users to touch only their own rows
--     (user_id stores the user's email; the browser task store writes these directly)
-- PREREQUISITE: server routes must query via the service-role client
-- (createAdminClient) before this is applied, or the app and bot API will break.

-- Enable RLS everywhere
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE allowed_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_access_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_usage_log ENABLE ROW LEVEL SECURITY;

-- Drop the wide-open policies
DROP POLICY IF EXISTS "Allow all operations on tasks" ON tasks;
DROP POLICY IF EXISTS "Allow all operations on workers" ON workers;
DROP POLICY IF EXISTS "Allow all operations on task_workers" ON task_workers;
DROP POLICY IF EXISTS "Allow all operations on work_history" ON work_history;
DROP POLICY IF EXISTS "Service role full access to admin_settings" ON admin_settings;
DROP POLICY IF EXISTS "Service role full access to allowed_users" ON allowed_users;
DROP POLICY IF EXISTS "Service role full access to api_keys" ON api_keys;
-- Names as they exist on the live project (created outside these migration files)
DROP POLICY IF EXISTS "Allow all on admin_settings" ON admin_settings;
DROP POLICY IF EXISTS "Allow all on allowed_users" ON allowed_users;
DROP POLICY IF EXISTS "Allow all on api_keys" ON api_keys;
DROP POLICY IF EXISTS "Allow all operations on documents" ON documents;

-- Advisor 0011: pin the trigger function's search_path
ALTER FUNCTION public.update_updated_at_column() SET search_path = '';

-- Owner-only access for signed-in users on the tables the browser writes to
CREATE POLICY "Owner access to tasks" ON tasks
  FOR ALL TO authenticated
  USING (user_id = auth.jwt() ->> 'email')
  WITH CHECK (user_id = auth.jwt() ->> 'email');

CREATE POLICY "Owner access to workers" ON workers
  FOR ALL TO authenticated
  USING (user_id = auth.jwt() ->> 'email')
  WITH CHECK (user_id = auth.jwt() ->> 'email');

CREATE POLICY "Owner access to task_workers" ON task_workers
  FOR ALL TO authenticated
  USING (user_id = auth.jwt() ->> 'email')
  WITH CHECK (user_id = auth.jwt() ->> 'email');

CREATE POLICY "Owner access to work_history" ON work_history
  FOR ALL TO authenticated
  USING (user_id = auth.jwt() ->> 'email')
  WITH CHECK (user_id = auth.jwt() ->> 'email');
