'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';

interface UsageSummary {
  userId: string;
  totalRequests: number;
  endpointCounts: Record<string, number>;
  lastActive: string;
}

interface UsageLog {
  id: string;
  user_id: string;
  endpoint: string;
  method: string;
  status_code: number;
  created_at: string;
}

export function UsageDashboard() {
  const [summary, setSummary] = useState<UsageSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Detail view
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [userLogs, setUserLogs] = useState<UsageLog[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set('startDate', new Date(startDate).toISOString());
      if (endDate) params.set('endDate', new Date(endDate + 'T23:59:59').toISOString());

      const res = await fetch(`/api/admin/usage?${params}`);
      const data = await res.json();
      if (res.ok) {
        setSummary(data.summary || []);
      }
    } catch (err) {
      console.error('Failed to fetch usage summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserDetail = async (userId: string, pageNum: number) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/usage/${encodeURIComponent(userId)}?page=${pageNum}&limit=20`);
      const data = await res.json();
      if (res.ok) {
        setUserLogs(data.logs || []);
        setTotalPages(data.pagination.totalPages);
        setPage(pageNum);
      }
    } catch (err) {
      console.error('Failed to fetch user detail:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUserClick = (userId: string) => {
    setSelectedUser(userId);
    fetchUserDetail(userId, 1);
  };

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedUser(null);
    fetchSummary();
  };

  const handleClearFilter = () => {
    setStartDate('');
    setEndDate('');
    setSelectedUser(null);
    setTimeout(fetchSummary, 0);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  // Detail view
  if (selectedUser) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => setSelectedUser(null)}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <ChevronLeft size={20} />
          </button>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Usage: {selectedUser}
          </h2>
        </div>

        {detailLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin text-gray-400" size={24} />
          </div>
        ) : userLogs.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="py-2 px-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Time</th>
                    <th className="py-2 px-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Method</th>
                    <th className="py-2 px-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Endpoint</th>
                    <th className="py-2 px-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {userLogs.map((log) => (
                    <tr key={log.id} className="border-b border-gray-100 dark:border-gray-700/50">
                      <td className="py-2 px-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {formatDate(log.created_at)}
                      </td>
                      <td className="py-2 px-3">
                        <span className="inline-block px-2 py-0.5 rounded text-xs font-mono bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                          {log.method}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-gray-700 dark:text-gray-300 font-mono text-xs">
                        {log.endpoint}
                      </td>
                      <td className="py-2 px-3">
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                          log.status_code < 400
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {log.status_code}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <button
                  onClick={() => fetchUserDetail(selectedUser, page - 1)}
                  disabled={page <= 1}
                  className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white disabled:opacity-50"
                >
                  <ChevronLeft size={16} /> Previous
                </button>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => fetchUserDetail(selectedUser, page + 1)}
                  disabled={page >= totalPages}
                  className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white disabled:opacity-50"
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="text-center py-8 text-gray-500 dark:text-gray-400">
            No API requests found for this user
          </p>
        )}
      </div>
    );
  }

  // Summary view
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
        Bot API Usage
      </h2>

      {/* Date filter */}
      <form onSubmit={handleFilter} className="flex flex-wrap gap-2 mb-4">
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="rounded-md border border-gray-300 bg-white py-2 px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          placeholder="Start date"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="rounded-md border border-gray-300 bg-white py-2 px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          placeholder="End date"
        />
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Filter
        </button>
        {(startDate || endDate) && (
          <button
            type="button"
            onClick={handleClearFilter}
            className="rounded-md bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
          >
            Clear
          </button>
        )}
      </form>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="animate-spin text-gray-400" size={24} />
        </div>
      ) : summary.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="py-2 px-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">User</th>
                <th className="py-2 px-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Total Requests</th>
                <th className="py-2 px-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Endpoints</th>
                <th className="py-2 px-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Last Active</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((row) => (
                <tr
                  key={row.userId}
                  onClick={() => handleUserClick(row.userId)}
                  className="border-b border-gray-100 dark:border-gray-700/50 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50"
                >
                  <td className="py-2 px-3 text-gray-900 dark:text-white font-medium">
                    {row.userId}
                  </td>
                  <td className="py-2 px-3 text-gray-700 dark:text-gray-300">
                    {row.totalRequests.toLocaleString()}
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(row.endpointCounts).slice(0, 3).map(([ep, count]) => (
                        <span key={ep} className="inline-block px-1.5 py-0.5 rounded text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                          {ep.replace('/api/tasks/', '')} ({count})
                        </span>
                      ))}
                      {Object.keys(row.endpointCounts).length > 3 && (
                        <span className="text-xs text-gray-500">+{Object.keys(row.endpointCounts).length - 3} more</span>
                      )}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">
                    {formatDate(row.lastActive)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-8">
          <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-3" />
          <p className="text-gray-500 dark:text-gray-400">
            No bot API activity recorded yet
          </p>
        </div>
      )}
    </div>
  );
}
