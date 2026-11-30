# Bot Document Upload Feature Design

## Overview

Enable bots to upload artifacts/documents when completing tasks or at any time during work. Documents are stored in Supabase Storage with metadata in PostgreSQL, accessible via a repurposed `/docs` page.

## Database Schema

New `documents` table:

```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,           -- owner's email (matches tasks pattern)
  task_id TEXT,                     -- optional link to a task
  filename TEXT NOT NULL,           -- original filename
  storage_path TEXT NOT NULL,       -- path in Supabase Storage bucket
  mime_type TEXT NOT NULL,          -- e.g., "text/markdown", "application/pdf"
  size_bytes BIGINT NOT NULL,       -- file size
  uploaded_by_worker_id TEXT,       -- which bot uploaded it
  uploaded_by_worker_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_documents_user_id ON documents(user_id);
CREATE INDEX idx_documents_task_id ON documents(task_id);
```

## API Endpoints

### New Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/documents/upload` | Upload document (standalone or task-linked) |
| GET | `/api/documents` | List all documents for user |
| GET | `/api/documents/[id]` | Get document metadata |
| GET | `/api/documents/[id]/content` | Get file content (view/download) |
| DELETE | `/api/documents/[id]` | Delete a document |

### POST /api/documents/upload

Upload a document via multipart/form-data.

**Request:**
```bash
curl -X POST \
  -H "X-API-Key: wc_your_api_key" \
  -F "file=@report.md" \
  -F "taskId=uuid-of-task" \
  http://localhost:3000/api/documents/upload
```

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| file | File | Yes | The file to upload (max 10MB) |
| taskId | string | No | Link document to a task |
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

### GET /api/documents

List all documents for the authenticated user.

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

### GET /api/documents/[id]

Get metadata for a specific document.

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

### GET /api/documents/[id]/content

Get file content for viewing or downloading.

**Response:**
- Text/markdown/code: Raw content with appropriate `Content-Type`
- Images: Image data for inline display
- Other files: Binary with `Content-Disposition: attachment`

### DELETE /api/documents/[id]

Delete a document (removes both metadata and storage file).

**Response:**
```json
{
  "success": true
}
```

### Extended: POST /api/tasks/complete

Add optional inline file uploads to task completion.

**Request:**
```json
{
  "workerId": "claude-bot-1",
  "taskId": "uuid-of-task",
  "message": "Task completed",
  "files": [
    {
      "filename": "summary.md",
      "content": "base64-encoded-content",
      "mimeType": "text/markdown"
    }
  ]
}
```

## Frontend: /docs Page

### Sidebar
- Fetches document list from `/api/documents`
- Groups by: "Task Artifacts" (has task_id) and "General Documents"
- Shows filename, upload date, file type icon
- Search filters by filename

### Viewer
- **Markdown/Text/Code**: Render inline with syntax highlighting
- **Images**: Display inline with `<img>`
- **PDF**: Embed or link to open in new tab
- **Other files**: Show metadata + download button

### Header Info Bar
- Filename, size, upload date
- Linked task (clickable)
- Uploader worker name
- Download and delete buttons

## Storage Configuration

### Supabase Storage
- Bucket: `documents` (private)
- Path pattern: `{user_id}/{document_id}/{filename}`
- Max file size: 10MB

### Security
- All endpoints require API key (bots) or user session (frontend)
- User isolation: can only access own documents
- Signed URLs with 5-minute expiry for downloads
- RLS policies enforce user_id matching

## Implementation Tasks

1. Create Supabase Storage bucket and database migration
2. Implement `/api/documents/upload` endpoint
3. Implement `/api/documents` (list) endpoint
4. Implement `/api/documents/[id]` (metadata) endpoint
5. Implement `/api/documents/[id]/content` endpoint
6. Implement `/api/documents/[id]` DELETE endpoint
7. Extend `/api/tasks/complete` with optional files array
8. Update frontend `/docs` page with new sidebar and viewer
9. Update `bolt-api.md` documentation
