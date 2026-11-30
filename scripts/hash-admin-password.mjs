#!/usr/bin/env node
// Prints a bcrypt hash and the SQL to set the WintonClawd admin password.
// Usage: node scripts/hash-admin-password.mjs '<strong password>'
import bcrypt from 'bcryptjs';

const password = process.argv[2];
if (!password || password.length < 12) {
  console.error('Usage: node scripts/hash-admin-password.mjs "<password of 12+ characters>"');
  process.exit(1);
}
const hash = await bcrypt.hash(password, 12);
console.log(`INSERT INTO admin_settings (id, password_hash, password_changed)
VALUES ('default', '${hash}', true)
ON CONFLICT (id) DO UPDATE SET password_hash = EXCLUDED.password_hash, password_changed = true;`);
