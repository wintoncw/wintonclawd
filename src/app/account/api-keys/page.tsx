'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { KeyRound, Plus, Trash2, Loader2, AlertTriangle, ShieldOff, Bot, BookOpen, RefreshCw } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { AuthModal } from '@/components/auth/AuthModal';
import { CopyButton } from '@/components/manual/CopyButton';

interface ApiKeyRow {
  id: string;
  name: string;
  keyPreview: string;
  createdAt: string;
  lastUsedAt: string | null;
  disabled: boolean;
}

interface CreatedKey {
  key: string;
  id: string;
  name: string;
  createdAt: string;
}

const MAX_NAME_LENGTH = 60;
const MAX_KEYS = 10;

function formatDateTime(value: string | null): string {
  if (!value) return 'Never';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function ApiKeysPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [botDisabled, setBotDisabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedKey | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const [keysRes, accessRes] = await Promise.all([fetch('/api/user/api-keys'), fetch('/api/user/access')]);
      if (keysRes.status === 401 || accessRes.status === 401) {
        setKeys([]);
        return;
      }
      if (!keysRes.ok) throw new Error('Failed to load API keys');
      const keysData = await keysRes.json();
      setKeys(Array.isArray(keysData.keys) ? keysData.keys : []);
      if (accessRes.ok) {
        const accessData = await accessRes.json();
        setBotDisabled(accessData.botDisabled === true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load API keys');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      // Nothing to fetch; the signed-out view is rendered below.
      return;
    }
    void load();
  }, [authLoading, user, load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setCreateError('Give the key a name.');
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      const res = await fetch('/api/user/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === 'Bot access disabled') setBotDisabled(true);
        throw new Error(data.error || 'Failed to create API key');
      }
      setCreated(data as CreatedKey);
      setName('');
      await load();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create API key');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (key: ApiKeyRow) => {
    if (!confirm(`Delete the key "${key.name}"? Any agent using it will stop working immediately.`)) return;
    setDeletingId(key.id);
    try {
      const res = await fetch('/api/user/api-keys', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key.id }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to delete API key');
      }
      setKeys((ks) => ks.filter((k) => k.id !== key.id));
      if (created?.id === key.id) setCreated(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete API key');
    } finally {
      setDeletingId(null);
    }
  };

  const header = (
    <div className="mb-6 flex items-center gap-3">
      <KeyRound className="h-6 w-6 text-gray-400" />
      <h1 className="text-2xl font-bold">API keys</h1>
      {user && !loading && !error && (
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-400">
          {keys.length}/{MAX_KEYS}
        </span>
      )}
    </div>
  );

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        {header}
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        {header}
        <div className="rounded-lg border border-gray-200 p-6 text-center dark:border-gray-800">
          <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">Sign in to create and manage your API keys.</p>
          <button
            onClick={() => setAuthModalOpen(true)}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Sign In
          </button>
        </div>
        <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      </div>
    );
  }

  const atLimit = keys.length >= MAX_KEYS;
  // While the list failed to load we do not know the key count, so block creating.
  const formBlocked = botDisabled || atLimit || creating || error !== null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {header}

      <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
        API keys let your AI agents read and update your board. Each key works only with your own tasks. New to this?
        Read{' '}
        <Link href="/manual#connect-a-bot" className="text-blue-600 hover:underline dark:text-blue-400">
          Connect a bot
        </Link>
        .
      </p>

      {botDisabled && (
        <div className="mb-6 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm dark:border-red-900 dark:bg-red-900/20">
          <ShieldOff className="h-5 w-5 shrink-0 text-red-500" />
          <div>
            <p className="font-semibold text-red-800 dark:text-red-300">Bot access is disabled for your account</p>
            <p className="text-red-700 dark:text-red-400">
              The administrator has disabled bot access. You cannot create new keys, and existing keys are rejected
              by the API. Contact the administrator if you think this is a mistake.
            </p>
          </div>
        </div>
      )}

      {/* Newly created key: shown once */}
      {created && (
        <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
          <div className="mb-2 flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
            <div className="text-sm">
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                Copy your new key &quot;{created.name}&quot; now
              </p>
              <p className="text-amber-800 dark:text-amber-300">
                This is the only time the full key is shown. Store it somewhere safe; if you lose it, delete it and
                create a new one.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="min-w-0 flex-1 break-all rounded-md border border-amber-200 bg-white px-3 py-2 font-mono text-xs text-gray-900 dark:border-amber-800 dark:bg-gray-900 dark:text-gray-100">
              {created.key}
            </code>
            <CopyButton text={created.key} label="Copy key" size="md" className="justify-center" />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <Link href="/manual#agent-prompt" className="text-blue-600 hover:underline dark:text-blue-400">
              Next: copy the agent prompt
            </Link>
            <button
              onClick={() => setCreated(null)}
              className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
            >
              I&apos;ve saved it
            </button>
          </div>
        </div>
      )}

      {/* Create form */}
      <form
        onSubmit={handleCreate}
        className="mb-6 rounded-lg border border-gray-200 p-4 dark:border-gray-800"
      >
        <label htmlFor="key-name" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
          New key name
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="key-name"
            type="text"
            value={name}
            maxLength={MAX_NAME_LENGTH}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Claude Code laptop"
            disabled={formBlocked}
            className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          />
          <button
            type="submit"
            disabled={formBlocked || !name.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create key
          </button>
        </div>
        {atLimit && !botDisabled && (
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            You have reached the limit of {MAX_KEYS} keys. Delete one to create another.
          </p>
        )}
        {createError && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{createError}</p>}
      </form>

      {/* Key list */}
      {error ? (
        <div className="flex flex-col gap-2 rounded-lg border border-red-200 p-4 dark:border-red-900/50 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 sm:self-center"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading keys...
        </div>
      ) : keys.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
          You have no API keys yet.
        </div>
      ) : (
        <ul className="space-y-2">
          {keys.map((k) => (
            <li
              key={k.id}
              className="flex flex-col gap-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{k.name}</span>
                  {k.disabled && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
                      Disabled by admin
                    </span>
                  )}
                </div>
                <code className="font-mono text-xs text-gray-500 dark:text-gray-400">{k.keyPreview}</code>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  Created {formatDateTime(k.createdAt)} · Last used {formatDateTime(k.lastUsedAt)}
                </p>
              </div>
              {k.disabled ? (
                <span className="self-start text-xs text-gray-500 dark:text-gray-400 sm:self-center">
                  Contact the administrator
                </span>
              ) : (
                <button
                  onClick={() => handleDelete(k)}
                  disabled={deletingId === k.id}
                  className="inline-flex items-center justify-center gap-1.5 self-start rounded-md px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-900/20 sm:self-center"
                  aria-label={`Delete key ${k.name}`}
                >
                  {deletingId === k.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link
          href="/manual#agent-prompt"
          className="flex items-center gap-3 rounded-lg border border-gray-200 p-4 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900"
        >
          <Bot className="h-5 w-5 text-blue-500" />
          <div>
            <p className="text-sm font-medium">Agent prompt</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Copy-paste instructions for your AI agent</p>
          </div>
        </Link>
        <Link
          href="/manual#api-reference"
          className="flex items-center gap-3 rounded-lg border border-gray-200 p-4 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900"
        >
          <BookOpen className="h-5 w-5 text-blue-500" />
          <div>
            <p className="text-sm font-medium">API reference</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Every endpoint, field and error code</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
