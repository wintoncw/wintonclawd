# OAuth Provider Setup Guide

This guide walks through configuring GitHub and Google OAuth for Supabase Auth.

---

## Prerequisites

- Supabase project with Auth enabled
- Your app's URL (e.g., `http://localhost:3000` for dev, or your production domain)
- Supabase project URL and callback URL format: `https://<your-project-ref>.supabase.co/auth/v1/callback`

---

## 1. GitHub OAuth App Setup

### Step 1: Create a GitHub OAuth App

1. Go to **GitHub** → **Settings** → **Developer settings** → **OAuth Apps**
   - Direct link: https://github.com/settings/developers
2. Click **"New OAuth App"**
3. Fill in the form:
   - **Application name**: `WintonClawd` (or your preferred name)
   - **Homepage URL**: `http://localhost:3000` (use your production URL for prod)
   - **Authorization callback URL**: `https://<your-project-ref>.supabase.co/auth/v1/callback`
     - Find your project ref in Supabase dashboard → Settings → General
4. Click **"Register application"**
5. On the app page:
   - Copy the **Client ID**
   - Click **"Generate a new client secret"** and copy the **Client Secret**
   - Save both — the secret is shown only once

### Step 2: Configure in Supabase

1. Go to **Supabase Dashboard** → your project → **Authentication** → **Providers**
2. Find **GitHub** in the provider list and enable it
3. Enter:
   - **Client ID**: (from Step 1)
   - **Client Secret**: (from Step 1)
4. Click **Save**

---

## 2. Google OAuth Credentials Setup

### Step 1: Create a Google Cloud Project (if you don't have one)

1. Go to https://console.cloud.google.com/
2. Click the project dropdown at the top → **"New Project"**
3. Name it (e.g., `WintonClawd`) and click **Create**
4. Select the new project

### Step 2: Configure OAuth Consent Screen

1. In Google Cloud Console, go to **APIs & Services** → **OAuth consent screen**
2. Select **External** (unless you have a Google Workspace org) → click **Create**
3. Fill in:
   - **App name**: `WintonClawd`
   - **User support email**: your email
   - **Developer contact email**: your email
4. Click **Save and Continue**
5. On **Scopes** page: click **Add or Remove Scopes**
   - Select `email` and `profile` (or `.../auth/userinfo.email` and `.../auth/userinfo.profile`)
   - Click **Update** → **Save and Continue**
6. On **Test users** page (if in testing mode):
   - Add your email addresses that will test the OAuth flow
   - Click **Save and Continue**
7. Click **Back to Dashboard**

### Step 3: Create OAuth Client ID

1. Go to **APIs & Services** → **Credentials**
2. Click **"+ Create Credentials"** → **"OAuth client ID"**
3. Select **Application type**: **Web application**
4. Fill in:
   - **Name**: `WintonClawd Web Client`
   - **Authorized JavaScript origins**:
     - `http://localhost:3000` (for dev)
     - Your production URL (if applicable)
   - **Authorized redirect URIs**:
     - `https://<your-project-ref>.supabase.co/auth/v1/callback`
5. Click **Create**
6. Copy the **Client ID** and **Client Secret** from the popup

### Step 4: Configure in Supabase

1. Go to **Supabase Dashboard** → your project → **Authentication** → **Providers**
2. Find **Google** in the provider list and enable it
3. Enter:
   - **Client ID**: (from Step 3)
   - **Client Secret**: (from Step 3)
4. Click **Save**

---

## 3. Supabase Email Configuration (for verification & password reset)

### Option A: Use Supabase Built-in Email (Development)

- Enabled by default — no configuration needed
- Rate limited to ~4 emails/hour on free tier
- Sufficient for development and small teams

### Option B: Custom SMTP (Production)

1. Go to **Supabase Dashboard** → **Authentication** → **Email Templates**
   - Customize the verification and password reset email templates if desired
2. Go to **Project Settings** → **Authentication** → **SMTP Settings**
3. Enable **Custom SMTP**
4. Enter your SMTP provider details:
   - **Host**: e.g., `smtp.resend.com`, `smtp.sendgrid.net`
   - **Port**: typically `465` (SSL) or `587` (TLS)
   - **Username**: your SMTP username
   - **Password**: your SMTP password/API key
   - **Sender email**: e.g., `noreply@yourdomain.com`
5. Click **Save**

---

## 4. Environment Variables

Add to your `.env.local`:

```bash
# Existing
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# New — your app's base URL (used for OAuth redirect)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **Note**: OAuth Client ID/Secret are configured in the Supabase dashboard, NOT in your app's env vars. Supabase handles the OAuth flow server-side.

---

## 5. Verification Checklist

After setup, verify each provider works:

- [ ] **GitHub**: Go to Supabase Dashboard → Authentication → Providers → GitHub shows "Enabled"
- [ ] **Google**: Go to Supabase Dashboard → Authentication → Providers → Google shows "Enabled"
- [ ] **Email**: Send a test invite from Supabase Dashboard → Authentication → Users → "Invite user"
- [ ] **Callback URL**: Confirm `https://<your-project-ref>.supabase.co/auth/v1/callback` is set in both GitHub and Google OAuth app settings
