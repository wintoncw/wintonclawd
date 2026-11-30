'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Search, RefreshCw, Users, KeyRound, Trash2 } from 'lucide-react';
import {
  ConfirmDialog,
  Notice,
  StatusBadge,
  formatDate,
  formatDateTime,
  neutralAction,
  warnAction,
  goodAction,
  dangerAction,
} from './shared';

// Shape returned by GET /api/admin/users -> { users: AdminUser[] }
interface AdminUser {
  id: string | null; // null = email owns API keys but has no Supabase Auth account
  email: string;
  name: string | null;
  createdAt: string | null;
  lastSignInAt: string | null;
  accountDisabled: boolean;
  botDisabled: boolean;
  apiKeyCount: number;
  lastApiUseAt: string | null;
}

type Field = 'accountDisabled' | 'botDisabled';

export function UserManagement() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null); // `${email}:${action}`
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pendingDelete, setPendingDelete] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load users');
      setUsers(data.users || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.email.toLowerCase().includes(q) || (u.name?.toLowerCase().includes(q) ?? false),
    );
  }, [users, query]);

  const toggle = async (user: AdminUser, field: Field) => {
    const next = !user[field];
    setBusy(`${user.email}:${field}`);
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, [field]: next }),
      });
      const data = await res.json();
      // A 502 means the change was saved but the sign-in ban failed; reflect the saved state.
      const saved = res.ok || typeof data.accountDisabled === 'boolean';
      if (saved) {
        setUsers((prev) =>
          prev.map((u) =>
            u.email === user.email
              ? {
                  ...u,
                  accountDisabled: data.accountDisabled ?? u.accountDisabled,
                  botDisabled: data.botDisabled ?? u.botDisabled,
                }
              : u,
          ),
        );
      }
      if (!res.ok) throw new Error(data.error || 'Failed to update user');
      const what = field === 'accountDisabled' ? 'Account' : 'Bot access';
      setSuccess(`${what} ${next ? 'disabled' : 'enabled'} for ${user.email}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user');
    } finally {
      setBusy(null);
    }
  };

  const resetPassword = async (user: AdminUser) => {
    if (!confirm(`Send a password reset email to ${user.email}?`)) return;
    setBusy(`${user.email}:reset`);
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/admin/reset-user-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset password');
      setSuccess(`Password reset initiated for ${user.email}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setBusy(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const email = pendingDelete.email;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete user');
      setUsers((prev) => prev.filter((u) => u.email !== email));
      setSuccess(`Deleted ${email}. Their task data was kept.`);
      setPendingDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user');
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const isBusy = (user: AdminUser, action: string) => busy === `${user.email}:${action}`;
  const anyBusy = (user: AdminUser) => busy?.startsWith(`${user.email}:`) ?? false;

  const renderActions = (user: AdminUser) => (
    <div className="flex flex-wrap gap-1.5">
      <button
        onClick={() => toggle(user, 'accountDisabled')}
        disabled={anyBusy(user)}
        className={user.accountDisabled ? goodAction : warnAction}
      >
        {isBusy(user, 'accountDisabled') && <Loader2 className="animate-spin" size={12} />}
        {user.accountDisabled ? 'Enable account' : 'Disable account'}
      </button>
      <button
        onClick={() => toggle(user, 'botDisabled')}
        disabled={anyBusy(user)}
        className={user.botDisabled ? goodAction : warnAction}
      >
        {isBusy(user, 'botDisabled') && <Loader2 className="animate-spin" size={12} />}
        {user.botDisabled ? 'Enable bot' : 'Disable bot'}
      </button>
      {user.id && (
        <button
          onClick={() => resetPassword(user)}
          disabled={anyBusy(user)}
          title="Send password reset"
          className={neutralAction}
        >
          {isBusy(user, 'reset') ? (
            <Loader2 className="animate-spin" size={12} />
          ) : (
            <KeyRound size={12} />
          )}
          Reset password
        </button>
      )}
      <button
        onClick={() => setPendingDelete(user)}
        disabled={anyBusy(user)}
        className={dangerAction}
      >
        <Trash2 size={12} />
        Delete
      </button>
    </div>
  );

  const disabledCount = users.filter((u) => u.accountDisabled).length;
  const botDisabledCount = users.filter((u) => u.botDisabled).length;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3 mb-2">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Users</h2>
        <button onClick={fetchUsers} disabled={loading} className={neutralAction} title="Refresh">
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        Anyone can sign up and use the app right away. Monitor users here and disable an account,
        disable bot access, or delete a user if needed.
      </p>

      {error && <Notice kind="error" message={error} />}
      {success && <Notice kind="success" message={success} />}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by email or name"
            className="w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1">
            <Users size={14} />
            {users.length} users
          </span>
          <span>{disabledCount} disabled</span>
          <span>{botDisabledCount} bot disabled</span>
        </div>
      </div>

      {loading && users.length === 0 ? (
        <div className="flex justify-center py-8">
          <Loader2 className="animate-spin text-gray-400" size={24} />
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-center py-8 text-gray-500 dark:text-gray-400">
          {users.length === 0 ? 'No users yet' : 'No users match your search'}
        </p>
      ) : (
        <>
          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {filtered.map((user) => (
              <li
                key={user.email}
                className="rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-700/50"
              >
                <div className="min-w-0">
                  {user.name && (
                    <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {user.name}
                    </div>
                  )}
                  <div className="text-sm text-gray-600 dark:text-gray-300 break-all">
                    {user.email}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <StatusBadge
                    active={!user.accountDisabled}
                    activeLabel="Account active"
                    inactiveLabel="Account disabled"
                  />
                  <StatusBadge
                    active={!user.botDisabled}
                    activeLabel="Bot enabled"
                    inactiveLabel="Bot disabled"
                  />
                  {!user.id && (
                    <span className="inline-flex items-center rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-600 dark:text-gray-300">
                      No login account
                    </span>
                  )}
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  <dt className="text-gray-500 dark:text-gray-400">Joined</dt>
                  <dd className="text-gray-800 dark:text-gray-200">{formatDate(user.createdAt)}</dd>
                  <dt className="text-gray-500 dark:text-gray-400">Last sign-in</dt>
                  <dd className="text-gray-800 dark:text-gray-200">
                    {formatDateTime(user.lastSignInAt)}
                  </dd>
                  <dt className="text-gray-500 dark:text-gray-400">API keys</dt>
                  <dd className="text-gray-800 dark:text-gray-200">{user.apiKeyCount}</dd>
                  <dt className="text-gray-500 dark:text-gray-400">Last API use</dt>
                  <dd className="text-gray-800 dark:text-gray-200">
                    {formatDateTime(user.lastApiUseAt)}
                  </dd>
                </dl>
                <div className="mt-3">{renderActions(user)}</div>
              </li>
            ))}
          </ul>

          {/* Desktop: table (scrolls inside its container if too wide) */}
          <div className="hidden md:block overflow-x-auto rounded-md border border-gray-200 dark:border-gray-700">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr className="text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  <th className="px-3 py-2">User</th>
                  <th className="px-3 py-2">Joined</th>
                  <th className="px-3 py-2">Last sign-in</th>
                  <th className="px-3 py-2">Account</th>
                  <th className="px-3 py-2">Bot</th>
                  <th className="px-3 py-2 text-right">Keys</th>
                  <th className="px-3 py-2">Last API use</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filtered.map((user) => (
                  <tr key={user.email} className="align-top">
                    <td className="px-3 py-3 max-w-[240px]">
                      {user.name && (
                        <div className="font-medium text-gray-900 dark:text-white truncate">
                          {user.name}
                        </div>
                      )}
                      <div className="text-gray-600 dark:text-gray-300 truncate" title={user.email}>
                        {user.email}
                      </div>
                      {!user.id && (
                        <div className="text-xs text-gray-400 dark:text-gray-500">
                          No login account
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-gray-700 dark:text-gray-300">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-gray-700 dark:text-gray-300">
                      {formatDateTime(user.lastSignInAt)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge active={!user.accountDisabled} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge active={!user.botDisabled} activeLabel="Enabled" />
                    </td>
                    <td className="px-3 py-3 text-right text-gray-700 dark:text-gray-300">
                      {user.apiKeyCount}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-gray-700 dark:text-gray-300">
                      {formatDateTime(user.lastApiUseAt)}
                    </td>
                    <td className="px-3 py-3 min-w-[220px]">{renderActions(user)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete user?"
        message={
          pendingDelete && (
            <>
              <p>
                This permanently deletes the login account for{' '}
                <span className="font-semibold text-gray-900 dark:text-white">
                  {pendingDelete.email}
                </span>{' '}
                and all of their API keys ({pendingDelete.apiKeyCount}). Their bots will stop
                working immediately.
              </p>
              <p className="mt-2">
                Task data is kept. This cannot be undone.{' '}
                {pendingDelete.accountDisabled
                  ? 'Because this account is disabled, the block stays in place if they sign up again with the same email.'
                  : 'They can sign up again with the same email and will see their old tasks. Disable the account first to block that.'}
              </p>
            </>
          )
        }
        confirmLabel="Delete user"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
