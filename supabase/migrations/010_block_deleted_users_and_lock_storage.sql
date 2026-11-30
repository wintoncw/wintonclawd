-- Migration 010: block deleted users' browser access + lock down document storage
--
-- 1) Deleted users. Admin "delete user" removes the Supabase Auth user, but the
--    browser's existing access token (JWT) stays valid until it expires (~1h).
--    The owner RLS policies on tasks/workers/task_workers/work_history (009)
--    call private.current_account_disabled(); after a delete there is no
--    user_controls row, so that returned false and the open tab kept access.
--    Now the helper also treats "no matching auth.users row" as blocked.
--
-- 2) Storage. storage.objects had three policies for role {public} on bucket
--    'documents' (SELECT / INSERT / DELETE) that never checked the owner, so
--    anyone with the public anon key could list, download, upload or delete any
--    user's documents. All document I/O goes through server routes using the
--    service-role client (createAdminClient), which bypasses RLS, so no client
--    policies are needed. Dropping them leaves the private bucket closed to
--    anon/authenticated clients.

CREATE OR REPLACE FUNCTION private.current_account_disabled()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    EXISTS (
      SELECT 1
      FROM public.user_controls c
      WHERE c.email = lower(auth.jwt() ->> 'email')
        AND c.account_disabled
    )
    OR NOT EXISTS (
      SELECT 1
      FROM auth.users u
      WHERE u.id = auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION private.current_account_disabled() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.current_account_disabled() TO authenticated;

DROP POLICY IF EXISTS "Users can view own documents in storage" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own documents from storage" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload documents" ON storage.objects;
