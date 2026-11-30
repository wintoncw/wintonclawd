# Spec: supabase-auth

## Purpose
Enable user authentication via Supabase Auth, supporting email/password and OAuth providers.

## Interface

### Components

#### AuthModal
```typescript
interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultView?: 'signin' | 'signup';
}
```

Features:
- Email/password sign in
- Email/password sign up
- Password reset flow
- OAuth providers (Google, GitHub)
- Error message display
- Loading states

#### UserMenu
```typescript
interface UserMenuProps {
  user: User;
  onSignOut: () => void;
}
```

Features:
- Display user avatar/display name
- Dropdown with account options
- Sign out button
- Link to profile settings

#### AuthProvider
```typescript
interface AuthProviderProps {
  children: React.ReactNode;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}
```

## Behavior

### Sign In Flow
1. User enters email/password
2. Call `supabase.auth.signInWithPassword()`
3. On success: close modal, update context
4. On error: display error message

### Sign Up Flow
1. User enters email/password
2. Call `supabase.auth.signUp()`
3. Create profile record in profiles table
4. On success: show confirmation message or auto-signin
5. On error: display error message

### Session Persistence
- Supabase handles token refresh automatically
- Session stored in cookies (httpOnly)
- `onAuthStateChange` listener updates context

## Dependencies
- @supabase/supabase-js
- lucide-react (icons)
