'use client';

import { FileText, Image, File, FileCode } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Document } from '@/app/docs/page';

interface DocsSidebarProps {
  documents: Document[];
  selectedId: string | null;
  onSelect: (doc: Document) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  loading: boolean;
}

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return Image;
  if (mimeType.includes('markdown') || mimeType === 'text/plain') return FileText;
  if (mimeType.includes('json') || mimeType.includes('javascript') || mimeType.includes('typescript'))
    return FileCode;
  return File;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function DocsSidebar({
  documents,
  selectedId,
  onSelect,
  searchQuery,
  onSearchChange,
  loading,
}: DocsSidebarProps) {
  const filtered = documents.filter((doc) =>
    doc.filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const taskDocs = filtered.filter((d) => d.task_id);
  const generalDocs = filtered.filter((d) => !d.task_id);

  return (
    <aside className="w-full shrink-0 border-b border-gray-200 dark:border-gray-800 sm:w-64 sm:border-b-0 sm:border-r">
      <div className="p-4">
        <input
          type="text"
          placeholder="Search documents..."
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      <nav className="max-h-[calc(100vh-10rem)] overflow-y-auto px-4 pb-4">
        {loading ? (
          <p className="text-sm text-gray-500">Loading...</p>
        ) : documents.length === 0 ? (
          <p className="text-sm text-gray-500">No documents yet. Bots can upload artifacts via the API.</p>
        ) : (
          <>
            {taskDocs.length > 0 && (
              <div className="mb-4">
                <h3 className="mb-2 text-xs font-semibold uppercase text-gray-500">Task Artifacts</h3>
                {taskDocs.map((doc) => {
                  const Icon = getFileIcon(doc.mime_type);
                  return (
                    <button
                      key={doc.id}
                      onClick={() => onSelect(doc)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                        selectedId === doc.id
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'
                          : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{doc.filename}</div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span>{formatSize(doc.size_bytes)}</span>
                          <span>&middot;</span>
                          <span>{formatDate(doc.created_at)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            {generalDocs.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase text-gray-500">General Documents</h3>
                {generalDocs.map((doc) => {
                  const Icon = getFileIcon(doc.mime_type);
                  return (
                    <button
                      key={doc.id}
                      onClick={() => onSelect(doc)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                        selectedId === doc.id
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'
                          : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{doc.filename}</div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span>{formatSize(doc.size_bytes)}</span>
                          <span>&middot;</span>
                          <span>{formatDate(doc.created_at)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </nav>
    </aside>
  );
}
