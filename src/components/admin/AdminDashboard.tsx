'use client';

import { useState } from 'react';
import { LogOut, Key, Users, Bot, BarChart3 } from 'lucide-react';
import { ChangePasswordForm } from './ChangePasswordForm';
import { UserManagement } from './UserManagement';
import { ApiKeyManagement } from './ApiKeyManagement';
import { UsageDashboard } from './UsageDashboard';

interface AdminDashboardProps {
  onLogout: () => void;
}

export function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'users' | 'apikeys' | 'usage' | 'password'>('users');
  const [passwordChanged, setPasswordChanged] = useState(false);

  const handleLogout = async () => {
    await fetch('/api/admin/session', { method: 'DELETE' });
    onLogout();
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 overflow-x-hidden">
      <header className="bg-white dark:bg-gray-800 shadow">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Admin Dashboard
          </h1>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex flex-shrink-0 items-center gap-2 px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
              activeTab === 'users'
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <Users size={18} />
            Users
          </button>
          <button
            onClick={() => setActiveTab('apikeys')}
            className={`flex flex-shrink-0 items-center gap-2 px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
              activeTab === 'apikeys'
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <Bot size={18} />
            Bot API Keys
          </button>
          <button
            onClick={() => setActiveTab('usage')}
            className={`flex flex-shrink-0 items-center gap-2 px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
              activeTab === 'usage'
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <BarChart3 size={18} />
            Usage
          </button>
          <button
            onClick={() => setActiveTab('password')}
            className={`flex flex-shrink-0 items-center gap-2 px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
              activeTab === 'password'
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <Key size={18} />
            Password
          </button>
        </div>

        {activeTab === 'users' && <UserManagement />}
        {activeTab === 'apikeys' && <ApiKeyManagement />}
        {activeTab === 'usage' && <UsageDashboard />}
        {activeTab === 'password' && (
          <ChangePasswordForm
            onSuccess={() => setPasswordChanged(true)}
          />
        )}

        {passwordChanged && (
          <div className="mt-4 p-4 rounded-md bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
            Password changed successfully!
          </div>
        )}
      </main>
    </div>
  );
}
