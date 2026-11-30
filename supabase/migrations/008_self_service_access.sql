-- Migration 008: self-service access
-- Replaces the admin approval model (allowed_users allowlist + bot_access_grants)
-- with a "monitor and disable" model:
--   * anyone who signs up can use the app and create their own API keys
--   * the admin can disable an account, disable a user's bot access, or disable
--     individual API keys (or delete them)
-- Additive only: safe to apply while the previous app version is still live.
-- allowed_users and bot_access_grants are left in place (unused) so no data is lost.

-- Per-user admin controls. One row per user that the admin has touched.
-- No row = account enabled, bot access enabled.
CREATE TABLE IF NOT EXISTS user_controls (
  email text PRIMARY KEY,                 -- always lowercase
  account_disabled boolean NOT NULL DEFAULT false,
  bot_disabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text
);

-- Server-only table: RLS on, no policies (service role only).
ALTER TABLE user_controls ENABLE ROW LEVEL SECURITY;

-- Per-key admin switch and usage tracking.
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS disabled boolean NOT NULL DEFAULT false;
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS last_used_at timestamptz;

-- Preserve prior revocations: users who hold API keys but no bot access grant
-- had their bot access revoked under the old model, so keep it disabled.
INSERT INTO user_controls (email, bot_disabled, updated_by)
SELECT DISTINCT lower(k.user_id), true, 'migration-008'
FROM api_keys k
WHERE NOT EXISTS (
  SELECT 1 FROM bot_access_grants g WHERE lower(g.user_id) = lower(k.user_id)
)
ON CONFLICT DO NOTHING;
