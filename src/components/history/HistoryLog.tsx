'use client';

import { useState } from 'react';
import { Inbox } from 'lucide-react';
import { useTaskStore } from '@/stores/taskStore';
import { WorkHistoryEntry } from '@/lib/types';
import HistoryEntry from './HistoryEntry';

const TYPE_OPTIONS = ['all', 'checkin', 'complete', 'abandon', 'stale'] as const;
const PAGE_SIZE = 25;

interface HistoryLogProps {
  filterTaskId?: string;
}

export default function HistoryLog({ filterTaskId }: HistoryLogProps) {
  const workHistory = useTaskStore((s) => s.workHistory);
  const workers = useTaskStore((s) => s.workers);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [workerFilter, setWorkerFilter] = useState<string>('all');
  const [page, setPage] = useState(0);

  // Get unique worker names from history
  const workerNames = [...new Set(workHistory.map((e) => e.workerName))];

  let filtered = [...workHistory].reverse();
  if (filterTaskId) {
    filtered = filtered.filter((e) => e.taskId === filterTaskId);
  }
  if (typeFilter !== 'all') {
    filtered = filtered.filter((e) => e.type === typeFilter);
  }
  if (workerFilter !== 'all') {
    filtered = filtered.filter((e) => e.workerName === workerFilter);
  }

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }}
        >
          {TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{t === 'all' ? 'All types' : t.charAt(0).toUpperCase() + t.slice(1)}</option>
          ))}
        </select>
        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
          value={workerFilter}
          onChange={(e) => { setWorkerFilter(e.target.value); setPage(0); }}
        >
          <option value="all">All workers</option>
          {workerNames.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
        <span className="ml-auto self-center text-xs text-gray-400">{filtered.length} entries</span>
      </div>

      {/* Entries */}
      {paged.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-gray-400">
          <Inbox className="h-8 w-8" />
          <p className="text-sm">No history entries</p>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          {paged.map((entry) => (
            <HistoryEntry key={entry.id} entry={entry} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
            className="rounded-lg px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
          >
            Previous
          </button>
          <span className="text-xs text-gray-400">
            {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
            disabled={page >= totalPages - 1}
            className="rounded-lg px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
