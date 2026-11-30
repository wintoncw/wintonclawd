'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminLogin } from '@/components/admin/AdminLogin';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { ChangePasswordForm } from '@/components/admin/ChangePasswordForm';

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(true);

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const res = await fetch('/api/admin/session');
      const data = await res.json();
      setAuthenticated(data.authenticated);
      setPasswordChanged(data.passwordChanged ?? true);
    } catch (err) {
      console.error('Session check failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (pwdChanged: boolean) => {
    setAuthenticated(true);
    setPasswordChanged(pwdChanged);
  };

  const handleLogout = () => {
    setAuthenticated(false);
    setPasswordChanged(true);
  };

  const handlePasswordChanged = () => {
    setPasswordChanged(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <Loader2 className="animate-spin text-gray-400" size={32} />
      </div>
    );
  }

  if (!authenticated) {
    return <AdminLogin onLogin={handleLogin} />;
  }

  if (!passwordChanged) {
    return <ChangePasswordForm onSuccess={handlePasswordChanged} isFirstTime />;
  }

  return <AdminDashboard onLogout={handleLogout} />;
}
