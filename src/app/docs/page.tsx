'use client';

import { useState, useEffect } from 'react';
import DocsSidebar from '@/components/docs/DocsSidebar';
import DocsViewer from '@/components/docs/DocsViewer';

export interface Document {
  id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  task_id: string | null;
  uploaded_by_worker_name: string | null;
  created_at: string;
}

export default function DocsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  async function fetchDocuments() {
    try {
      setLoading(true);
      const res = await fetch('/api/documents');
      if (res.status === 401) {
        // Not logged in - this is expected, show empty state
        setDocuments([]);
        setError(null);
        return;
      }
      if (!res.ok) throw new Error('Failed to fetch documents');
      const data = await res.json();
      setDocuments(data.documents || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this document?')) return;
    try {
      const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      setDocuments((docs) => docs.filter((d) => d.id !== id));
      if (selectedDoc?.id === id) setSelectedDoc(null);
    } catch (err) {
      alert('Failed to delete document');
    }
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col px-4 sm:flex-row">
      <DocsSidebar
        documents={documents}
        selectedId={selectedDoc?.id || null}
        onSelect={(doc) => setSelectedDoc(doc)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        loading={loading}
      />
      <div className="flex-1 overflow-y-auto">
        {error ? (
          <div className="p-6 text-red-500">{error}</div>
        ) : selectedDoc ? (
          <DocsViewer document={selectedDoc} onDelete={() => handleDelete(selectedDoc.id)} />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-500">
            {loading ? 'Loading...' : documents.length === 0 ? 'No documents yet' : 'Select a document to view'}
          </div>
        )}
      </div>
    </div>
  );
}
