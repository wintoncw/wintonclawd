-- Admin settings table (singleton - only one row)
CREATE TABLE IF NOT EXISTS admin_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  password_hash TEXT NOT NULL,
  password_changed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Allowed users table
CREATE TABLE IF NOT EXISTS allowed_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- API keys table
CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,  -- email of the user this key belongs to
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_api_keys_key ON api_keys(key);
CREATE INDEX IF NOT EXISTS idx_allowed_users_email ON allowed_users(email);

-- No default admin password is seeded. Set one after migrating:
--   node scripts/hash-admin-password.mjs '<strong password>'
-- then run the printed INSERT ... ON CONFLICT statement in the Supabase SQL editor.

-- Enable RLS but allow all operations (admin-only access controlled at API level)
ALTER TABLE admin_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE allowed_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

-- Policies to allow service role full access
CREATE POLICY "Service role full access to admin_settings" ON admin_settings
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access to allowed_users" ON allowed_users
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access to api_keys" ON api_keys
  FOR ALL USING (true) WITH CHECK (true);
