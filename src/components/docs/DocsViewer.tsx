'use client';

import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Download, Trash2, ExternalLink } from 'lucide-react';
import type { Document } from '@/app/docs/page';

interface DocsViewerProps {
  document: Document;
  onDelete: () => void;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocsViewer({ document, onDelete }: DocsViewerProps) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isImage = document.mime_type.startsWith('image/');
  const isMarkdown =
    document.mime_type === 'text/markdown' || document.filename.endsWith('.md');
  const isText =
    document.mime_type.startsWith('text/') ||
    document.mime_type === 'application/json' ||
    document.mime_type === 'application/xml' ||
    isMarkdown; // Also treat markdown files as text even if MIME type is wrong

  useEffect(() => {
    setLoading(true);
    setError(null);
    setContent(null);

    if (isText || isMarkdown) {
      fetch(`/api/documents/${document.id}/content`)
        .then((res) => {
          if (!res.ok) throw new Error('Failed to load');
          return res.text();
        })
        .then(setContent)
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [document.id, isText, isMarkdown]);

  const contentUrl = `/api/documents/${document.id}/content`;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800">
        <div>
          <h1 className="text-lg font-semibold">{document.filename}</h1>
          <div className="mt-1 flex gap-4 text-sm text-gray-500">
            <span>{formatSize(document.size_bytes)}</span>
            <span>{formatDate(document.created_at)}</span>
            {document.uploaded_by_worker_name && (
              <span>by {document.uploaded_by_worker_name}</span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <a
            href={contentUrl}
            download={document.filename}
            className="flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-medium hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700"
          >
            <Download className="h-4 w-4" />
            Download
          </a>
          <button
            onClick={onDelete}
            className="flex items-center gap-1 rounded-lg bg-red-100 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="text-gray-500">Loading...</div>
        ) : error ? (
          <div className="text-red-500">{error}</div>
        ) : isImage ? (
          <img
            src={contentUrl}
            alt={document.filename}
            className="max-h-full max-w-full object-contain"
          />
        ) : isMarkdown && content ? (
          <article className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          </article>
        ) : isText && content ? (
          <pre className="whitespace-pre-wrap rounded-lg bg-gray-100 p-4 text-sm dark:bg-gray-900">
            {content}
          </pre>
        ) : (
          <div className="flex flex-col items-center justify-center gap-4 py-12 text-gray-500">
            <p>Preview not available for this file type</p>
            <a
              href={contentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-blue-500 hover:underline"
            >
              <ExternalLink className="h-4 w-4" />
              Open in new tab
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
