'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Search, RefreshCw, Key, Trash2 } from 'lucide-react';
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

// Shape returned by GET /api/admin/api-keys -> { keys: AdminApiKey[] }.
// `id` is the api_keys primary key (uuid); full keys are never sent to the admin UI.
interface AdminApiKey {
  id: string;
  userEmail: string;
  name: string;
  keyPreview: string;
  createdAt: string | null;
  lastUsedAt: string | null;
  disabled: boolean;
}

export function ApiKeyManagement() {
  const [keys, setKeys] = useState<AdminApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pendingDelete, setPendingDelete] = useState<AdminApiKey | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchKeys = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/api-keys');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load API keys');
      setKeys(data.keys || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load API keys');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return keys;
    return keys.filter(
      (k) =>
        k.userEmail.toLowerCase().includes(q) ||
        k.name.toLowerCase().includes(q) ||
        k.keyPreview.toLowerCase().includes(q)
    );
  }, [keys, query]);

  const toggle = async (key: AdminApiKey) => {
    const next = !key.disabled;
    setBusy(key.id);
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/admin/api-keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key.id, disabled: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update API key');
      setKeys((prev) => prev.map((k) => (k.id === key.id ? { ...k, disabled: next } : k)));
      setSuccess(`Key "${key.name}" (${key.userEmail}) ${next ? 'disabled' : 'enabled'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update API key');
    } finally {
      setBusy(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const key = pendingDelete;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/admin/api-keys', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete API key');
      setKeys((prev) => prev.filter((k) => k.id !== key.id));
      setSuccess(`Deleted key "${key.name}" (${key.userEmail})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete API key');
    } finally {
      setPendingDelete(null);
      setDeleting(false);
    }
  };

  const renderActions = (key: AdminApiKey) => (
    <div className="flex flex-wrap gap-1.5">
      <button
        onClick={() => toggle(key)}
        disabled={busy === key.id}
        className={key.disabled ? goodAction : warnAction}
      >
        {busy === key.id && <Loader2 className="animate-spin" size={12} />}
        {key.disabled ? 'Enable' : 'Disable'}
      </button>
      <button
        onClick={() => setPendingDelete(key)}
        disabled={busy === key.id}
        className={dangerAction}
      >
        <Trash2 size={12} />
        Delete
      </button>
    </div>
  );

  const disabledCount = keys.filter((k) => k.disabled).length;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3 mb-2">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Bot API Keys</h2>
        <button onClick={fetchKeys} disabled={loading} className={neutralAction} title="Refresh">
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        Users create their own API keys from their account. Disable a key to block it temporarily,
        or delete it to revoke it permanently.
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
            placeholder="Search by owner, name or key"
            className="w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1">
            <Key size={14} />
            {keys.length} keys
          </span>
          <span>{disabledCount} disabled</span>
        </div>
      </div>

      {loading && keys.length === 0 ? (
        <div className="flex justify-center py-8">
          <Loader2 className="animate-spin text-gray-400" size={24} />
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-center py-8 text-gray-500 dark:text-gray-400">
          {keys.length === 0 ? 'No API keys yet' : 'No keys match your search'}
        </p>
      ) : (
        <>
          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {filtered.map((key) => (
              <li
                key={key.id}
                className="rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-700/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-gray-900 dark:text-white truncate">{key.name}</div>
                    <div className="text-xs text-gray-600 dark:text-gray-300 break-all">{key.userEmail}</div>
                  </div>
                  <StatusBadge active={!key.disabled} />
                </div>
                <code className="mt-2 block text-xs text-gray-500 dark:text-gray-400 break-all">{key.keyPreview}</code>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  <dt className="text-gray-500 dark:text-gray-400">Created</dt>
                  <dd className="text-gray-800 dark:text-gray-200">{formatDate(key.createdAt)}</dd>
                  <dt className="text-gray-500 dark:text-gray-400">Last used</dt>
                  <dd className="text-gray-800 dark:text-gray-200">{formatDateTime(key.lastUsedAt)}</dd>
                </dl>
                <div className="mt-3">{renderActions(key)}</div>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden md:block overflow-x-auto rounded-md border border-gray-200 dark:border-gray-700">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr className="text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  <th className="px-3 py-2">Owner</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Key</th>
                  <th className="px-3 py-2">Created</th>
                  <th className="px-3 py-2">Last used</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filtered.map((key) => (
                  <tr key={key.id} className="align-top">
                    <td className="px-3 py-3 max-w-[220px] truncate text-gray-700 dark:text-gray-300" title={key.userEmail}>
                      {key.userEmail}
                    </td>
                    <td className="px-3 py-3 max-w-[180px] truncate font-medium text-gray-900 dark:text-white" title={key.name}>
                      {key.name}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <code className="text-xs text-gray-500 dark:text-gray-400">{key.keyPreview}</code>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-gray-700 dark:text-gray-300">
                      {formatDate(key.createdAt)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-gray-700 dark:text-gray-300">
                      {formatDateTime(key.lastUsedAt)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge active={!key.disabled} />
                    </td>
                    <td className="px-3 py-3">{renderActions(key)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete API key?"
        message={
          pendingDelete && (
            <p>
              Delete the key{' '}
              <span className="font-semibold text-gray-900 dark:text-white">&quot;{pendingDelete.name}&quot;</span>{' '}
              (<code className="text-xs">{pendingDelete.keyPreview}</code>) owned by{' '}
              <span className="font-semibold text-gray-900 dark:text-white">{pendingDelete.userEmail}</span>?
              Any bot using it will stop working immediately. This cannot be undone.
            </p>
          )
        }
        confirmLabel="Delete key"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
