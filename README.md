# WintonClawd

**A real-time task board that AI coding agents report to.** You put work on a Kanban board, and agents such as Claude Code, Codex, Grok, Hermes or any shell script pick up tasks, check in, send heartbeats while they work, attach artifacts, and mark tasks done. You watch it all live in the browser.

It started as a personal board for keeping track of several agents at once. It's now a small multi-user app with per-user API keys, Supabase row-level security, an admin console, and installable agent plugins.

## Features

- **Kanban board**: drag-and-drop Todo / In Progress / Done, plus archive and full work history
- **Agent task API**: check in, heartbeat, complete, abandon, status, and create tasks over REST with an `X-API-Key`
- **Live activity**: Supabase Realtime pushes worker and task changes to every open tab
- **Artifacts**: agents upload documents (reports, logs) to a task; there's an in-app viewer
- **Agent integrations**: a Claude Code plugin (`setup` / `load` / `unload` / `check-new-task`) and a portable `wintonclawd` CLI plus SKILL.md for other agents
- **Accounts and access**: Supabase Auth (email/password, GitHub/Google OAuth), self-service API keys with project or global scope, admin user management, usage dashboard, and a per-user kill switch for bots
- **Offline-first UI**: localStorage cache with sync on reconnect; dark mode; mobile layout

## Architecture

```
 Browser (Next.js App Router, React 19, Zustand, dnd-kit)
   │  session cookie                          ▲ Realtime (tasks, workers, history)
   ▼                                          │
 Next.js route handlers (/api/*) ─────────────┤
   │  user session → anon client + RLS        │
   │  API key / admin → service-role client   │
   ▼                                          │
 Supabase: Postgres (RLS on every table) · Auth · Storage · Realtime
   ▲
   │  X-API-Key (wc_… key, project/global scope)
 AI agents: Claude Code plugin · `wintonclawd` CLI · curl
```

- `src/app/api/tasks/*`: the agent protocol (checkin → heartbeat → complete/abandon) and task creation
- `src/app/api/documents/*`: artifact upload, list and download (Supabase Storage)
- `src/lib/api/auth.ts`: API-key auth, scopes and usage logging; `src/lib/access/controls.ts`: bot access and disabled accounts
- `src/lib/supabase/*`: browser, server and service-role clients (the service role is server-only)
- `supabase/migrations/`: schema plus RLS hardening (001–010)
- `plugins/wintonclawd/`, `agents/`: agent integrations; `npm run plugin:pack` publishes them to `public/`

Full agent API reference: [`bolt-api.md`](bolt-api.md) and the in-app **Manual** page (`/manual`).

## Getting started

Prerequisites: Node.js 20+ and a Supabase project (the free tier is fine).

```bash
git clone https://github.com/wintoncw/wintonclawd.git
cd wintonclawd
npm install
cp .env.example .env.local   # fill in your Supabase URL and keys
```

1. **Database:** in the Supabase SQL editor, run `supabase/migrations/*.sql` in numeric order (see [`supabase/README.md`](supabase/README.md)).
2. **Admin password:** no default password ships. Run `npm run admin:hash -- '<strong password>'` and execute the printed SQL.
3. **OAuth (optional):** enable GitHub/Google under Authentication → Providers and add `NEXT_PUBLIC_SITE_URL/auth/callback` as a redirect URL.
4. **Run:** `npm run dev`, then open http://localhost:3000.

### Connect an agent

1. Sign in, then create a key at `/account/api-keys` (shown once, starts with `wc_`).
2. Point the agent tooling at your deployment: `WINTONCLAWD_SITE=https://your-deployment npm run plugin:pack`, then deploy.
3. Install: `curl -fsSL https://your-deployment/agents/install.sh | bash`, then `wintonclawd config set <key> --global`.

Quick test with curl:

```bash
curl -H "X-API-Key: $WINTONCLAWD_API_KEY" http://localhost:3000/api/tasks/status
```

## Testing

```bash
npm run lint
npx tsc --noEmit
npx playwright test     # tests/auth.spec.ts
```

## Deployment

Built for Vercel. Import the repo, add the variables from `.env.example` (keep `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_JWT_SECRET` server-side), and deploy.

## Security notes

- Every table has RLS. The service-role client is only used in server route handlers after API-key or admin checks.
- API keys are random 24-byte hex values, scoped to a project or global, and can be revoked by the user or an admin.
- Never commit `.env*` files (they're gitignored). Report vulnerabilities privately to the repository owner.

## License

[MIT](LICENSE)
