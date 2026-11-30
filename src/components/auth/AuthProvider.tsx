'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useTaskStore } from '@/stores/taskStore';

interface User {
  email: string;
  id: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkSession();

    // Listen for auth state changes (e.g., OAuth redirect, sign out in another tab)
    const supabase = createClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.email) {
        // Re-check via API (disabled accounts get no session)
        checkSession();
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkSession = async () => {
    try {
      const res = await fetch('/api/auth/session');
      const data = await res.json();

      if (data.authenticated) {
        // Keep the same object when nothing changed, so token refreshes don't re-trigger board setup
        setUser((prev) => (prev?.email === data.email && prev?.id === data.id ? prev : { email: data.email, id: data.id }));
      } else if (data.disabled === true) {
        // The admin disabled this account: end the browser session and explain why.
        setUser(null);
        try {
          await createClient().auth.signOut();
        } catch {
          // ignore; we are leaving the page anyway
        }
        if (window.location.pathname !== '/access-denied') {
          window.location.href = '/access-denied?reason=disabled';
        }
      } else {
        setUser(null);
      }
    } catch (err) {
      console.error('Session check failed:', err);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      // 1. Unsubscribe from realtime channels to prevent stale events
      useTaskStore.getState().unsubscribe();
      // 2. Clear in-memory store state (also sets userId to null)
      useTaskStore.getState().clearStore();
      // 3. Clear persisted store via Zustand's persist API (prevents re-write race)
      useTaskStore.persist.clearStorage();
      // 4. Also remove directly as safety net
      localStorage.removeItem('winton-clawd-tasks');
      // 5. Sign out from server
      await fetch('/api/auth/logout', { method: 'POST' });
      // 6. Sign out from client-side Supabase to clear cookies/session
      const supabaseClient = createClient();
      await supabaseClient.auth.signOut();
    } catch (err) {
      console.error('Sign out failed:', err);
    } finally {
      // Always clear and redirect, even on error
      useTaskStore.persist.clearStorage();
      localStorage.removeItem('winton-clawd-tasks');
      setUser(null);
      window.location.href = '/';
    }
  };

  const value: AuthContextValue = {
    user,
    isLoading,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
