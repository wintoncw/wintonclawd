-- Migration 009: make browser (RLS) access respect "account disabled"
-- The board reads/writes tasks, workers, task_workers and work_history directly
-- from the browser with the user's JWT. Migration 007's owner policies only
-- checked user_id = auth.jwt()->>'email', so an admin "disable" (user_controls)
-- did not stop that access until the Supabase Auth ban took effect and the
-- user's access token expired. This adds a user_controls check to those policies.
--
-- user_controls has RLS on with no policies, so the authenticated role cannot
-- read it directly. A SECURITY DEFINER helper in a non-exposed schema does the
-- lookup (it is not reachable through PostgREST RPC).

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.current_account_disabled()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_controls c
    WHERE c.email = lower(auth.jwt() ->> 'email')
      AND c.account_disabled
  );
$$;

REVOKE ALL ON FUNCTION private.current_account_disabled() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.current_account_disabled() TO authenticated;

DROP POLICY IF EXISTS "Owner access to tasks" ON tasks;
CREATE POLICY "Owner access to tasks" ON tasks
  FOR ALL TO authenticated
  USING (user_id = auth.jwt() ->> 'email' AND NOT (SELECT private.current_account_disabled()))
  WITH CHECK (user_id = auth.jwt() ->> 'email' AND NOT (SELECT private.current_account_disabled()));

DROP POLICY IF EXISTS "Owner access to workers" ON workers;
CREATE POLICY "Owner access to workers" ON workers
  FOR ALL TO authenticated
  USING (user_id = auth.jwt() ->> 'email' AND NOT (SELECT private.current_account_disabled()))
  WITH CHECK (user_id = auth.jwt() ->> 'email' AND NOT (SELECT private.current_account_disabled()));

DROP POLICY IF EXISTS "Owner access to task_workers" ON task_workers;
CREATE POLICY "Owner access to task_workers" ON task_workers
  FOR ALL TO authenticated
  USING (user_id = auth.jwt() ->> 'email' AND NOT (SELECT private.current_account_disabled()))
  WITH CHECK (user_id = auth.jwt() ->> 'email' AND NOT (SELECT private.current_account_disabled()));

DROP POLICY IF EXISTS "Owner access to work_history" ON work_history;
CREATE POLICY "Owner access to work_history" ON work_history
  FOR ALL TO authenticated
  USING (user_id = auth.jwt() ->> 'email' AND NOT (SELECT private.current_account_disabled()))
  WITH CHECK (user_id = auth.jwt() ->> 'email' AND NOT (SELECT private.current_account_disabled()));
