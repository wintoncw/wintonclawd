# Supabase Setup Guide

## Quick Start

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click "New Project"
3. Choose your organization
4. Enter project name: `winton-clawd`
5. Set database password (save this securely!)
6. Choose region closest to you
7. Click "Create new project"

### 2. Run Database Migrations

1. In your Supabase dashboard, go to the **SQL Editor**
2. Click **New query**
3. Run the migrations in order:
   - `supabase/migrations/003_admin_tables.sql` - Admin settings, allowed users, API keys
   - `supabase/migrations/004_fix_user_id_type.sql` - Tasks, workers, work history (uses email as user_id)
4. Paste each SQL file into the editor and click **Run**

**Note:** Migration 004 replaces the original 001 schema to use TEXT user_id (email) instead of UUID references to auth.users. This aligns with the app's email-based allowlist authentication system.

### 3. Get API Keys

1. Go to **Project Settings** (gear icon)
2. Click **API** in the sidebar
3. Copy these values:
   - **Project URL**: `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public**: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role secret**: `SUPABASE_SERVICE_ROLE_KEY`

### 4. Configure Environment Variables

Create a `.env.local` file in your project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

⚠️ **Never commit `.env.local` to git!** It's already in `.gitignore`.

### 5. (Optional) Enable GitHub OAuth

1. In Supabase dashboard, go to **Authentication** > **Providers**
2. Find **GitHub** and enable it
3. Go to GitHub > Settings > Developer settings > OAuth Apps
4. Create a new OAuth App:
   - Application name: WintonClawd
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `https://your-project-id.supabase.co/auth/v1/callback`
5. Copy Client ID and Client Secret to Supabase GitHub provider settings

### 6. Start Development Server

```bash
npm install
npm run dev
```

Visit `http://localhost:3000` and click "Sign In" to test authentication.

## Deployment

### Vercel

1. Push your code to GitHub
2. Connect your repo to Vercel
3. In Vercel project settings, add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Update Supabase Auth settings:
   - Go to Authentication > URL Configuration
   - Add your Vercel domain to "Redirect URLs"
5. Deploy!

## Troubleshooting

### "Invalid API key" error
- Double-check your environment variables
- Ensure you're using the `anon` key for client, `service_role` for server

### Realtime not working
- Check that Realtime is enabled in Supabase Dashboard > Database > Replication
- Ensure tables are added to the `supabase_realtime` publication

### RLS errors
- Check that RLS policies are created (in the migration)
- Verify user is authenticated
- Check browser console for detailed error messages
