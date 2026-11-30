'use client';

import HistoryLog from '@/components/history/HistoryLog';

export default function HistoryPage() {
  return (
    <main className="mx-auto max-w-3xl p-4">
      <h1 className="mb-4 text-lg font-bold">Work History</h1>
      <HistoryLog />
    </main>
  );
}
