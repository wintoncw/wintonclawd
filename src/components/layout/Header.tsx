'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { LayoutDashboard, FileText, History, Wifi, WifiOff, BookOpen, Archive } from 'lucide-react';
import ActivityIcon from './ActivityIcon';
import ThemeToggle from './ThemeToggle';
import { AuthModal } from '@/components/auth/AuthModal';
import { UserMenu } from '@/components/auth/UserMenu';
import { useAuth } from '@/components/auth/AuthProvider';
import { useTaskStore } from '@/stores/taskStore';
import { startHeartbeatMonitor, stopHeartbeatMonitor } from '@/lib/heartbeat';

export default function Header() {
  const isOnline = useTaskStore((s) => s.isOnline);
  const isSyncing = useTaskStore((s) => s.isSyncing);
  const pendingSync = useTaskStore((s) => s.pendingSync);
  
  const { user, isLoading, signOut } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    startHeartbeatMonitor();
    return () => stopHeartbeatMonitor();
  }, []);

  // Set user ID in store when auth changes
  useEffect(() => {
    const { setUserId } = useTaskStore.getState();
    setUserId(user?.email || null);
  }, [user]);

  const pendingCount = pendingSync.length;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/80 backdrop-blur dark:border-gray-800 dark:bg-gray-950/80">
        <div className="flex h-14 items-center justify-between px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-3">
            <ActivityIcon />
            <Link href="/" className="hidden text-lg font-bold tracking-tight sm:inline">
              WintonClawd
            </Link>
            {/* Online/Offline indicator */}
            <div className="hidden items-center gap-1.5 text-xs sm:flex" title={isOnline ? 'Online' : 'Offline'}>
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-green-500" />
                  {isSyncing && <span className="text-gray-500">Syncing...</span>}
                  {pendingCount > 0 && !isSyncing && (
                    <span className="text-amber-500">{pendingCount} pending</span>
                  )}
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-red-500" />
                  <span className="text-red-500">Offline</span>
                  {pendingCount > 0 && (
                    <span className="text-amber-500">{pendingCount} pending</span>
                  )}
                </>
              )}
            </div>
          </div>
          <nav className="flex items-center gap-0.5 sm:gap-1">
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-lg px-1.5 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800 sm:px-3"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Board</span>
            </Link>
            <Link
              href="/history"
              className="flex items-center gap-1.5 rounded-lg px-1.5 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800 sm:px-3"
            >
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">History</span>
            </Link>
            <Link
              href="/archive"
              className="flex items-center gap-1.5 rounded-lg px-1.5 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800 sm:px-3"
            >
              <Archive className="h-4 w-4" />
              <span className="hidden sm:inline">Archive</span>
            </Link>
            <Link
              href="/docs"
              className="flex items-center gap-1.5 rounded-lg px-1.5 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800 sm:px-3"
            >
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Documents</span>
            </Link>
            {user && (
              <Link
                href="/manual"
                className="flex items-center gap-1.5 rounded-lg px-1.5 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800 sm:px-3"
                title="Manual and API docs"
              >
                <BookOpen className="h-4 w-4" />
                <span className="hidden sm:inline">Manual</span>
              </Link>
            )}
            <ThemeToggle />
            
            {/* Auth UI */}
            {!isLoading && (
              <>
                {user ? (
                  <UserMenu
                    user={user}
                    onSignOut={signOut}
                  />
                ) : (
                  <button
                    onClick={() => setAuthModalOpen(true)}
                    className="ml-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Sign In
                  </button>
                )}
              </>
            )}
          </nav>
        </div>
      </header>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </>
  );
}
