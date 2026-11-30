# Document Upload Feature Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Enable bots to upload artifacts/documents to Supabase Storage, viewable via repurposed /docs page.

**Architecture:** New `documents` table stores metadata, Supabase Storage bucket holds files. API endpoints handle upload/list/view/delete with same auth pattern as tasks. Frontend /docs page fetches from API and renders content based on mime type.

**Tech Stack:** Next.js API routes, Supabase Storage + PostgreSQL, multipart/form-data for uploads, base64 for inline completion uploads.

---

## Task 1: Create Supabase Storage Bucket and Database Table

**Files:**
- Migration via Supabase MCP tool

**Step 1: Create storage bucket**

Use MCP to create private `documents` bucket.

**Step 2: Create documents table**

Apply migration with this SQL:

```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  task_id TEXT,
  filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  uploaded_by_worker_id TEXT,
  uploaded_by_worker_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_documents_user_id ON documents(user_id);
CREATE INDEX idx_documents_task_id ON documents(task_id);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own documents"
  ON documents FOR SELECT
  USING (user_id = current_setting('request.jwt.claims', true)::json->>'email');

CREATE POLICY "Users can insert own documents"
  ON documents FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can delete own documents"
  ON documents FOR DELETE
  USING (user_id = current_setting('request.jwt.claims', true)::json->>'email');
```

**Step 3: Update TypeScript types**

Modify: `src/lib/supabase/database.types.ts`

Add to Database['public']['Tables']:

```typescript
documents: {
  Row: {
    id: string;
    user_id: string;
    task_id: string | null;
    filename: string;
    storage_path: string;
    mime_type: string;
    size_bytes: number;
    uploaded_by_worker_id: string | null;
    uploaded_by_worker_name: string | null;
    created_at: string;
  };
  Insert: {
    id?: string;
    user_id: string;
    task_id?: string | null;
    filename: string;
    storage_path: string;
    mime_type: string;
    size_bytes: number;
    uploaded_by_worker_id?: string | null;
    uploaded_by_worker_name?: string | null;
    created_at?: string;
  };
  Update: {
    id?: string;
    user_id?: string;
    task_id?: string | null;
    filename?: string;
    storage_path?: string;
    mime_type?: string;
    size_bytes?: number;
    uploaded_by_worker_id?: string | null;
    uploaded_by_worker_name?: string | null;
    created_at?: string;
  };
  Relationships: [];
};
```

Add export: `export type DocumentRow = Tables<'documents'>;`

**Step 4: Verify build passes**

Run: `npm run build`
Expected: Build succeeds

**Step 5: Commit**

```bash
git add src/lib/supabase/database.types.ts
git commit -m "feat: add documents table types for artifact storage"
```

---

## Task 2: Implement POST /api/documents/upload Endpoint

**Files:**
- Create: `src/app/api/documents/upload/route.ts`

**Step 1: Create the upload route**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { authenticateRequest } from '@/lib/api/auth';
import type { TablesInsert } from '@/lib/supabase/database.types';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
};

export async function OPTIONS() {
  return NextResponse.json(null, { headers: corsHeaders });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth.success) {
      return NextResponse.json(
        { error: auth.error },
        { status: 401, headers: corsHeaders }
      );
    }

    const userId = auth.userId!;
    const supabase = await createClient();

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const taskId = formData.get('taskId') as string | null;
    const workerId = formData.get('workerId') as string | null;
    const workerName = formData.get('workerName') as string | null;
    const filenameOverride = formData.get('filename') as string | null;

    if (!file) {
      return NextResponse.json(
        { error: 'Missing required field: file' },
        { status: 400, headers: corsHeaders }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB` },
        { status: 400, headers: corsHeaders }
      );
    }

    const filename = filenameOverride || file.name;
    const documentId = crypto.randomUUID();
    const storagePath = `${userId}/${documentId}/${filename}`;

    // Upload to storage
    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return NextResponse.json(
        { error: 'Failed to upload file' },
        { status: 500, headers: corsHeaders }
      );
    }

    // Insert metadata
    const documentData: TablesInsert<'documents'> = {
      id: documentId,
      user_id: userId,
      task_id: taskId || null,
      filename,
      storage_path: storagePath,
      mime_type: file.type || 'application/octet-stream',
      size_bytes: file.size,
      uploaded_by_worker_id: workerId || null,
      uploaded_by_worker_name: workerName || null,
    };

    const { data, error: insertError } = await supabase
      .from('documents')
      .insert(documentData)
      .select()
      .single();

    if (insertError) {
      // Cleanup storage on metadata failure
      await supabase.storage.from('documents').remove([storagePath]);
      console.error('Document insert error:', insertError);
      return NextResponse.json(
        { error: 'Failed to save document metadata' },
        { status: 500, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      {
        success: true,
        document: {
          id: data.id,
          filename: data.filename,
          mime_type: data.mime_type,
          size_bytes: data.size_bytes,
          task_id: data.task_id,
          created_at: data.created_at,
        },
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Invalid request' },
      { status: 400, headers: corsHeaders }
    );
  }
}
```

**Step 2: Verify build passes**

Run: `npm run build`
Expected: Build succeeds with new route listed

**Step 3: Commit**

```bash
git add src/app/api/documents/upload/route.ts
git commit -m "feat: add document upload API endpoint"
```

---

## Task 3: Implement GET /api/documents Endpoint (List)

**Files:**
- Create: `src/app/api/documents/route.ts`

**Step 1: Create the list route**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { authenticateRequest } from '@/lib/api/auth';
import { getUserSession } from '@/lib/auth/session';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
};

export async function OPTIONS() {
  return NextResponse.json(null, { headers: corsHeaders });
}

export async function GET(request: NextRequest) {
  try {
    // Try API key auth first, then session auth
    let userId: string | null = null;

    const apiAuth = await authenticateRequest(request);
    if (apiAuth.success) {
      userId = apiAuth.userId!;
    } else {
      const session = await getUserSession();
      if (session?.email) {
        userId = session.email;
      }
    }

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: corsHeaders }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from('documents')
      .select('id, filename, mime_type, size_bytes, task_id, uploaded_by_worker_name, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Documents list error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch documents' },
        { status: 500, headers: corsHeaders }
      );
    }

    return NextResponse.json({ documents: data || [] }, { headers: corsHeaders });
  } catch (error) {
    console.error('Documents list error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}
```

**Step 2: Verify build passes**

Run: `npm run build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add src/app/api/documents/route.ts
git commit -m "feat: add document list API endpoint"
```

---

## Task 4: Implement GET /api/documents/[id] Endpoint (Metadata)

**Files:**
- Create: `src/app/api/documents/[id]/route.ts`

**Step 1: Create the metadata route**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { authenticateRequest } from '@/lib/api/auth';
import { getUserSession } from '@/lib/auth/session';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
};

export async function OPTIONS() {
  return NextResponse.json(null, { headers: corsHeaders });
}

async function getAuthenticatedUserId(request: NextRequest): Promise<string | null> {
  const apiAuth = await authenticateRequest(request);
  if (apiAuth.success) {
    return apiAuth.userId!;
  }
  const session = await getUserSession();
  return session?.email || null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: corsHeaders }
      );
    }

    const { id } = await params;
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404, headers: corsHeaders }
      );
    }

    return NextResponse.json({ document: data }, { headers: corsHeaders });
  } catch (error) {
    console.error('Document get error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: corsHeaders }
      );
    }

    const { id } = await params;
    const supabase = await createClient();

    // Get document first to get storage path
    const { data: doc, error: fetchError } = await supabase
      .from('documents')
      .select('storage_path')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError || !doc) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404, headers: corsHeaders }
      );
    }

    // Delete from storage
    await supabase.storage.from('documents').remove([doc.storage_path]);

    // Delete metadata
    const { error: deleteError } = await supabase
      .from('documents')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (deleteError) {
      console.error('Document delete error:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete document' },
        { status: 500, headers: corsHeaders }
      );
    }

    return NextResponse.json({ success: true }, { headers: corsHeaders });
  } catch (error) {
    console.error('Document delete error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}
```

**Step 2: Verify build passes**

Run: `npm run build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add src/app/api/documents/[id]/route.ts
git commit -m "feat: add document metadata and delete API endpoints"
```

---

## Task 5: Implement GET /api/documents/[id]/content Endpoint

**Files:**
- Create: `src/app/api/documents/[id]/content/route.ts`

**Step 1: Create the content route**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { authenticateRequest } from '@/lib/api/auth';
import { getUserSession } from '@/lib/auth/session';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
};

// MIME types that should be displayed inline
const INLINE_MIME_TYPES = [
  'text/plain',
  'text/markdown',
  'text/html',
  'text/css',
  'text/javascript',
  'application/json',
  'application/xml',
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/svg+xml',
  'image/webp',
];

export async function OPTIONS() {
  return NextResponse.json(null, { headers: corsHeaders });
}

async function getAuthenticatedUserId(request: NextRequest): Promise<string | null> {
  const apiAuth = await authenticateRequest(request);
  if (apiAuth.success) {
    return apiAuth.userId!;
  }
  const session = await getUserSession();
  return session?.email || null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: corsHeaders }
      );
    }

    const { id } = await params;
    const supabase = await createClient();

    // Get document metadata
    const { data: doc, error: fetchError } = await supabase
      .from('documents')
      .select('storage_path, filename, mime_type')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError || !doc) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404, headers: corsHeaders }
      );
    }

    // Download from storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('documents')
      .download(doc.storage_path);

    if (downloadError || !fileData) {
      console.error('Storage download error:', downloadError);
      return NextResponse.json(
        { error: 'Failed to retrieve file' },
        { status: 500, headers: corsHeaders }
      );
    }

    // Determine content disposition
    const isInline = INLINE_MIME_TYPES.some(
      (type) => doc.mime_type.startsWith(type.split('/')[0]) || doc.mime_type === type
    );
    const disposition = isInline ? 'inline' : `attachment; filename="${doc.filename}"`;

    return new NextResponse(fileData, {
      headers: {
        ...corsHeaders,
        'Content-Type': doc.mime_type,
        'Content-Disposition': disposition,
      },
    });
  } catch (error) {
    console.error('Content fetch error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}
```

**Step 2: Verify build passes**

Run: `npm run build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add src/app/api/documents/[id]/content/route.ts
git commit -m "feat: add document content download API endpoint"
```

---

## Task 6: Extend POST /api/tasks/complete with File Uploads

**Files:**
- Modify: `src/app/api/tasks/complete/route.ts`

**Step 1: Add file upload support to complete endpoint**

Add imports at top:

```typescript
import type { Tables, TablesInsert } from '@/lib/supabase/database.types';
```

Replace the POST function body after getting the request body to handle files:

After line `const { workerId, taskId, message } = body;` add:

```typescript
    const files = body.files as Array<{
      filename: string;
      content: string; // base64
      mimeType: string;
    }> | undefined;
```

Before the final `return NextResponse.json({ success: true, durationMs }, ...)`, add file upload logic:

```typescript
    // Handle file uploads if provided
    const uploadedDocuments: Array<{ id: string; filename: string }> = [];
    if (files && Array.isArray(files)) {
      for (const file of files) {
        if (!file.filename || !file.content) continue;

        try {
          const buffer = Buffer.from(file.content, 'base64');
          const documentId = crypto.randomUUID();
          const storagePath = `${userId}/${documentId}/${file.filename}`;
          const mimeType = file.mimeType || 'application/octet-stream';

          // Upload to storage
          const { error: uploadError } = await supabase.storage
            .from('documents')
            .upload(storagePath, buffer, {
              contentType: mimeType,
              upsert: false,
            });

          if (uploadError) {
            console.error('File upload error:', uploadError);
            continue;
          }

          // Insert metadata
          const documentData: TablesInsert<'documents'> = {
            id: documentId,
            user_id: userId,
            task_id: taskId,
            filename: file.filename,
            storage_path: storagePath,
            mime_type: mimeType,
            size_bytes: buffer.length,
            uploaded_by_worker_id: workerId,
            uploaded_by_worker_name: worker.worker_name,
          };

          const { data: docData } = await supabase
            .from('documents')
            .insert(documentData)
            .select('id, filename')
            .single();

          if (docData) {
            uploadedDocuments.push({ id: docData.id, filename: docData.filename });
          }
        } catch (err) {
          console.error('File processing error:', err);
        }
      }
    }
```

Update the final return to include documents:

```typescript
    return NextResponse.json(
      { success: true, durationMs, documents: uploadedDocuments },
      { headers: corsHeaders }
    );
```

**Step 2: Verify build passes**

Run: `npm run build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add src/app/api/tasks/complete/route.ts
git commit -m "feat: extend task complete endpoint with file uploads"
```

---

## Task 7: Update Frontend /docs Page

**Files:**
- Modify: `src/app/docs/page.tsx`
- Modify: `src/components/docs/DocsSidebar.tsx`
- Modify: `src/components/docs/DocsViewer.tsx`

**Step 1: Update docs page to fetch from API**

Replace `src/app/docs/page.tsx`:

```typescript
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
    <div className="flex h-[calc(100vh-3.5rem)] flex-col sm:flex-row">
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
            {loading ? 'Loading...' : 'Select a document to view'}
          </div>
        )}
      </div>
    </div>
  );
}
```

**Step 2: Update DocsSidebar**

Replace `src/components/docs/DocsSidebar.tsx`:

```typescript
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
                        <div className="text-xs text-gray-500">{formatSize(doc.size_bytes)}</div>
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
                        <div className="text-xs text-gray-500">{formatSize(doc.size_bytes)}</div>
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
```

**Step 3: Update DocsViewer**

Replace `src/components/docs/DocsViewer.tsx`:

```typescript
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

  const isText =
    document.mime_type.startsWith('text/') ||
    document.mime_type === 'application/json' ||
    document.mime_type === 'application/xml';
  const isImage = document.mime_type.startsWith('image/');
  const isMarkdown =
    document.mime_type === 'text/markdown' || document.filename.endsWith('.md');

  useEffect(() => {
    setLoading(true);
    setError(null);
    setContent(null);

    if (isText) {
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
  }, [document.id, isText]);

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
```

**Step 4: Verify build passes**

Run: `npm run build`
Expected: Build succeeds

**Step 5: Commit**

```bash
git add src/app/docs/page.tsx src/components/docs/DocsSidebar.tsx src/components/docs/DocsViewer.tsx
git commit -m "feat: update docs page to display uploaded documents"
```

---

## Task 8: Update bolt-api.md Documentation

**Files:**
- Modify: `bolt-api.md`

**Step 1: Add document endpoints documentation**

Add the following section after the existing endpoint documentation (before "Typical Bot Workflow"):

```markdown
---

### POST /api/documents/upload

Upload a document (standalone or task-linked).

**Request (multipart/form-data):**
```bash
curl -X POST \
  -H "X-API-Key: wc_your_api_key" \
  -F "file=@report.md" \
  -F "taskId=uuid-of-task" \
  -F "workerId=claude-bot-1" \
  -F "workerName=Claude" \
  http://localhost:3000/api/documents/upload
```

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| file | File | Yes | The file to upload (max 10MB) |
| taskId | string | No | Link document to a task |
| workerId | string | No | ID of uploading worker |
| workerName | string | No | Name of uploading worker |
| filename | string | No | Override original filename |

**Response (201 Created):**
```json
{
  "success": true,
  "document": {
    "id": "uuid",
    "filename": "report.md",
    "mime_type": "text/markdown",
    "size_bytes": 1234,
    "task_id": "uuid-of-task",
    "created_at": "2024-01-15T10:00:00Z"
  }
}
```

---

### GET /api/documents

List all documents for the authenticated user.

**Request:**
```bash
curl -X GET \
  -H "X-API-Key: wc_your_api_key" \
  http://localhost:3000/api/documents
```

**Response:**
```json
{
  "documents": [
    {
      "id": "uuid",
      "filename": "report.md",
      "mime_type": "text/markdown",
      "size_bytes": 1234,
      "task_id": "uuid-of-task",
      "uploaded_by_worker_name": "Claude",
      "created_at": "2024-01-15T10:00:00Z"
    }
  ]
}
```

---

### GET /api/documents/{id}

Get metadata for a specific document.

**Request:**
```bash
curl -X GET \
  -H "X-API-Key: wc_your_api_key" \
  http://localhost:3000/api/documents/uuid-of-document
```

**Response:**
```json
{
  "document": {
    "id": "uuid",
    "filename": "report.md",
    "mime_type": "text/markdown",
    "size_bytes": 1234,
    "task_id": "uuid-of-task",
    "uploaded_by_worker_id": "claude-bot-1",
    "uploaded_by_worker_name": "Claude",
    "created_at": "2024-01-15T10:00:00Z"
  }
}
```

---

### GET /api/documents/{id}/content

Download or view document content.

**Request:**
```bash
curl -X GET \
  -H "X-API-Key: wc_your_api_key" \
  http://localhost:3000/api/documents/uuid-of-document/content
```

**Response:** Raw file content with appropriate Content-Type header.

---

### DELETE /api/documents/{id}

Delete a document.

**Request:**
```bash
curl -X DELETE \
  -H "X-API-Key: wc_your_api_key" \
  http://localhost:3000/api/documents/uuid-of-document
```

**Response:**
```json
{
  "success": true
}
```

---

### POST /api/tasks/complete (Extended)

The complete endpoint now accepts optional file uploads.

**Request with files:**
```bash
curl -X POST \
  -H "X-API-Key: wc_your_api_key" \
  -H "Content-Type: application/json" \
  -d '{
    "workerId": "claude-bot-1",
    "taskId": "uuid-of-task",
    "message": "Task completed with report",
    "files": [
      {
        "filename": "summary.md",
        "content": "IyBTdW1tYXJ5Ci4uLg==",
        "mimeType": "text/markdown"
      }
    ]
  }' \
  http://localhost:3000/api/tasks/complete
```

**Additional Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| files | array | No | Array of files to upload |
| files[].filename | string | Yes | Filename for the document |
| files[].content | string | Yes | Base64-encoded file content |
| files[].mimeType | string | No | MIME type (default: application/octet-stream) |

**Response (with documents):**
```json
{
  "success": true,
  "durationMs": 120000,
  "documents": [
    {
      "id": "uuid",
      "filename": "summary.md"
    }
  ]
}
```
```

**Step 2: Update Quick Reference table**

Add new rows to the quick reference table:

```markdown
| POST | `/api/documents/upload` | Upload a document |
| GET | `/api/documents` | List all documents |
| GET | `/api/documents/{id}` | Get document metadata |
| GET | `/api/documents/{id}/content` | Download document content |
| DELETE | `/api/documents/{id}` | Delete a document |
```

**Step 3: Update Typical Bot Workflow**

Add step for uploading artifacts:

```markdown
## Typical Bot Workflow

1. **Get tasks** - Call `/api/tasks/status` to see available tasks
2. **Create task (optional)** - Call `POST /api/tasks` if you need to create a new task
3. **Pick a task** - Choose a task with `status: "todo"` or `status: "in-progress"`
4. **Check in** - Call `/api/tasks/checkin` with the task ID
5. **Work** - Do the actual work
6. **Heartbeat** - Call `/api/tasks/heartbeat` periodically (every 2-5 minutes)
7. **Upload artifacts (optional)** - Call `/api/documents/upload` to save work products
8. **Complete or Abandon** - Call `/api/tasks/complete` (with optional inline files) or `/api/tasks/abandon`
```

**Step 4: Commit**

```bash
git add bolt-api.md
git commit -m "docs: add document upload API documentation"
```

---

## Task 9: Final Verification

**Step 1: Run full build**

Run: `npm run build`
Expected: Build succeeds with all new routes listed

**Step 2: Run lint**

Run: `npm run lint`
Expected: No errors

**Step 3: Manual test checklist**

- [ ] Start dev server: `npm run dev`
- [ ] Navigate to /docs page - should show empty state
- [ ] Upload a test document via API
- [ ] Refresh /docs - document appears in sidebar
- [ ] Click document - content displays
- [ ] Delete document - removed from list

**Step 4: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix: address any issues found during verification"
```
