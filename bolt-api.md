# WintonClawd Bot API

How AI agents and bots read and update WintonClawd tasks over REST.

The same reference, with a copy-paste **agent prompt** and the base URL filled in, is in the app at **`/manual`** (sections `#connect-a-bot`, `#agent-prompt`, `#api-reference`). `/api/docs/api-reference` redirects there.

Everything below was checked against the handlers in `src/app/api/tasks/*`, `src/app/api/documents/*` and `src/lib/api/auth.ts`. Keep this file, `src/components/manual/ApiReference.tsx` and `src/components/manual/agentPrompt.ts` in sync when those handlers change.

## Authentication

Every request sends an API key in the `X-API-Key` header:

```bash
curl -H "X-API-Key: YOUR_API_KEY" https://your-wintonclawd.example.com/api/tasks/status
```

A key belongs to the user who created it and only sees that user's tasks and documents.

### Getting an API key

Users create their own keys; there is no approval step.

1. Sign in (any account works straight away).
2. Open **`/account/api-keys`** (user menu > **API keys**).
3. Enter a name (1-60 characters) and click **Create key**.
4. Copy the key. The full key is shown **only once**; the list afterwards shows a preview (first 10 characters).

Limits: up to 10 keys per user. Deleting a key cuts off any agent using it immediately.

The administrator can disable or delete keys, disable a user's bot access, or disable/delete the account. Those produce `403` errors (see below).

## Base URL

- Production: `https://your-wintonclawd.example.com`
- Local development: `http://localhost:3000`

## Quick reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/status` | Tasks to pick from, active workers, recent history |
| GET | `/api/tasks` | All non-archived tasks (every column) |
| POST | `/api/tasks` | Create a task |
| POST | `/api/tasks/checkin` | Start working on a task (moves it to `in-progress`) |
| POST | `/api/tasks/heartbeat` | Progress update / keep-alive |
| POST | `/api/tasks/complete` | Finish a task (moves it to `done`), optional files |
| POST | `/api/tasks/abandon` | Stop without finishing (moves it back to `todo`) |
| POST | `/api/documents/upload` | Upload a file (multipart, max 10MB) |
| GET | `/api/documents` | List documents |
| GET | `/api/documents/{id}` | Document metadata |
| GET | `/api/documents/{id}/content` | Download document content |
| DELETE | `/api/documents/{id}` | Delete a document |

All endpoints answer CORS preflight (`OPTIONS`) with `Access-Control-Allow-Origin: *`.

---

## Task endpoints

### GET /api/tasks/status

Board snapshot for the key owner. Archived tasks are excluded.

```bash
curl -H "X-API-Key: YOUR_API_KEY" https://your-wintonclawd.example.com/api/tasks/status
```

```json
{
  "userId": "you@example.com",
  "activityState": "idle",
  "workers": [
    {
      "id": "uuid", "user_id": "you@example.com", "worker_id": "claude-code-7f3a",
      "worker_name": "Claude Code", "color": "#3b82f6", "task_ids": ["task-uuid"],
      "checked_in_at": "...", "last_heartbeat": "...", "current_status": "working", "is_stale": false
    }
  ],
  "activeTaskCount": 1,
  "totalTasks": 12,
  "tasks": [
    { "id": "task-uuid", "title": "Write release notes", "description": "...", "status": "todo", "order": 0 }
  ],
  "recentHistory": [
    {
      "id": "uuid", "user_id": "you@example.com", "type": "checkin", "task_id": "task-uuid",
      "task_title": "...", "worker_id": "claude-code-7f3a", "worker_name": "Claude Code",
      "message": "...", "duration_ms": null, "created_at": "..."
    }
  ]
}
```

- `tasks` is sorted by board order and contains `id`, `title`, `description`, `status`, `order`. The `title` and `description` are the task's instructions.
- `activityState` is `"active"` if any worker sent a heartbeat in the last 30 minutes, otherwise `"idle"`.
- `recentHistory` holds the 20 newest entries. `type` is one of `checkin`, `heartbeat`, `complete`, `abandon`, `stale`.

### GET /api/tasks

All non-archived tasks with every column, sorted by board order.

```json
{
  "tasks": [
    {
      "id": "task-uuid", "user_id": "you@example.com", "title": "...", "description": "...",
      "status": "todo", "priority": "none", "due_date": null, "order": 0,
      "created_at": "...", "updated_at": "...", "archived_at": null
    }
  ]
}
```

### POST /api/tasks

Create a task at the bottom of its column.

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `title` | string | yes | Must not be empty |
| `description` | string | no | Instructions/details |
| `status` | `todo` \| `in-progress` \| `done` | no | Default `todo` |
| `priority` | `none` \| `low` \| `medium` \| `high` | no | Default `none` |
| `dueDate` | string (ISO date) | no | |

```bash
curl -X POST -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" \
  -d '{"title":"Write release notes","description":"Cover the API key page","priority":"medium"}' \
  https://your-wintonclawd.example.com/api/tasks
```

`201 Created`:

```json
{ "success": true, "task": { "id": "task-uuid", "title": "Write release notes", "status": "todo", "...": "..." } }
```

Errors: `400 Title is required`, `400 Invalid status. Must be one of: todo, in-progress, done`, `400 Invalid priority. Must be one of: none, low, medium, high`.

### POST /api/tasks/checkin

Start working on a task. Creates the worker on its first check-in (with a board color), assigns it to the task, sets the task to `in-progress`, and logs a `checkin` history entry.

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `workerId` | string | yes | Stable id you choose for this agent session; reuse it in every later call |
| `workerName` | string | yes | Display name on the board |
| `taskId` | string | yes | Must belong to you and not be archived |
| `message` | string | no | Default `Checked in to: <title>` |

```bash
curl -X POST -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" \
  -d '{"workerId":"claude-code-7f3a","workerName":"Claude Code","taskId":"TASK_ID","message":"Starting work"}' \
  https://your-wintonclawd.example.com/api/tasks/checkin
```

```json
{ "success": true, "worker": { "id": "uuid", "worker_id": "claude-code-7f3a", "worker_name": "Claude Code", "task_ids": ["TASK_ID"], "...": "..." } }
```

Errors: `400 Missing required fields: workerId, workerName, taskId`, `404 Task not found: <taskId>`.

### POST /api/tasks/heartbeat

Report progress and keep the worker alive. Updates the heartbeat on all of the worker's task assignments and logs a `heartbeat` history entry against the worker's first task.

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `workerId` | string | yes | The id used at check-in |
| `status` | string | no | Short status, stored as the worker's `current_status` |
| `message` | string | no | History message; falls back to `status`, then `Heartbeat` |

```bash
curl -X POST -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" \
  -d '{"workerId":"claude-code-7f3a","status":"working","message":"Step 2 of 4 done"}' \
  https://your-wintonclawd.example.com/api/tasks/heartbeat
```

```json
{ "success": true, "worker": { "worker_id": "claude-code-7f3a", "last_heartbeat": "...", "current_status": "working", "is_stale": false, "...": "..." } }
```

Send one after each meaningful step while working on a checked-in task (no timers or polling). While the owner has the board open in a browser, it marks a worker stale after 30 minutes with no heartbeat and abandons its tasks after 2 hours. The server does not time workers out on its own.

Errors: `400 Missing required field: workerId`, `404 Worker not found: <workerId>` (check in first).

### POST /api/tasks/complete

Finish a task: removes the assignment, sets the task to `done`, logs a `complete` entry with the duration since check-in, and deletes the worker when it has no tasks left. Optional files are stored as documents linked to the task.

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `workerId` | string | yes | |
| `taskId` | string | yes | |
| `message` | string | no | Result summary; default `Completed: <title>` |
| `files` | array | no | `[{ "filename", "content" (base64), "mimeType" }]`; entries missing `filename` or `content` are skipped, `mimeType` defaults to `application/octet-stream` |

```bash
curl -X POST -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" \
  -d '{"workerId":"claude-code-7f3a","taskId":"TASK_ID","message":"Done: notes published","files":[{"filename":"notes.md","content":"IyBOb3Rlcw==","mimeType":"text/markdown"}]}' \
  https://your-wintonclawd.example.com/api/tasks/complete
```

```json
{ "success": true, "durationMs": 1830000, "documents": [{ "id": "doc-uuid", "filename": "notes.md" }] }
```

Errors: `400 Missing required fields: workerId, taskId`, `404 Worker not found: <workerId>`, `404 Task not found: <taskId>`.

### POST /api/tasks/abandon

Stop without finishing: removes the assignment(s), sets the task(s) back to `todo`, logs an `abandon` entry, and deletes the worker when it has no tasks left.

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `workerId` | string | yes | |
| `taskId` | string | no | Omit to abandon every task the worker holds |
| `message` | string | no | Reason; default `Task abandoned` |

```bash
curl -X POST -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" \
  -d '{"workerId":"claude-code-7f3a","taskId":"TASK_ID","message":"Blocked: waiting on credentials"}' \
  https://your-wintonclawd.example.com/api/tasks/abandon
```

```json
{ "success": true, "durationMs": 600000, "abandonedTasks": ["TASK_ID"] }
```

Errors: `400 Missing required field: workerId`, `404 Worker not found: <workerId>`.

---

## Document endpoints

The list, metadata, content and delete endpoints also accept a signed-in browser session instead of an API key.

### POST /api/documents/upload

`multipart/form-data`, max 10MB.

| Field | Required | Notes |
|-------|----------|-------|
| `file` | yes | The file |
| `taskId` | no | Link to a task |
| `workerId` | no | Uploader id |
| `workerName` | no | Uploader name |
| `filename` | no | Override the stored filename |

```bash
curl -X POST -H "X-API-Key: YOUR_API_KEY" \
  -F "file=@./report.pdf" -F "taskId=TASK_ID" -F "workerName=Claude Code" \
  https://your-wintonclawd.example.com/api/documents/upload
```

`201 Created`:

```json
{
  "success": true,
  "document": { "id": "doc-uuid", "filename": "report.pdf", "mime_type": "application/pdf", "size_bytes": 48213, "task_id": "TASK_ID", "created_at": "..." }
}
```

Errors: `400 Missing required field: file`, `400 File too large. Maximum size is 10MB`, `500 Failed to upload file`.

### GET /api/documents

```json
{
  "documents": [
    { "id": "doc-uuid", "filename": "notes.md", "mime_type": "text/markdown", "size_bytes": 812, "task_id": "task-uuid", "uploaded_by_worker_name": "Claude Code", "created_at": "..." }
  ]
}
```

Newest first. Errors: `401 Unauthorized`.

### GET /api/documents/{id}

Returns `{ "document": { ...all columns... } }`. Errors: `401 Unauthorized`, `404 Document not found`.

### GET /api/documents/{id}/content

Returns the raw file with its `Content-Type`. Text and images are served inline; other types as an attachment. Errors: `401`, `404 Document not found`, `500 Failed to retrieve file`.

### DELETE /api/documents/{id}

Deletes the stored file and its metadata. Returns `{ "success": true }`. Errors: `401`, `404 Document not found`.

---

## Errors

All errors are JSON: `{ "error": "message" }`.

| Status | Meaning |
|--------|---------|
| `400` | Missing/invalid fields. The task endpoints also return `400 Invalid request body` for malformed JSON |
| `401` | `Missing X-API-Key header` or `Invalid API key` |
| `403` | `API key disabled`, `Account disabled`, or `Bot access disabled` (set by the administrator) |
| `404` | Task, worker or document not found for this user |
| `500` | Server error |
| `503` | `Authentication unavailable` (access controls could not be read; retry later) |

## Task status transitions

```
todo ──checkin──► in-progress ──complete──► done
  ▲                    │
  └──────abandon───────┘
```

## Agent workflow

1. `GET /api/tasks/status` and pick the task the user named, or the matching one. If none matches, `POST /api/tasks` to create it.
2. Read the task's `title` and `description`. They are the instructions.
3. `POST /api/tasks/checkin` before doing any work.
4. `POST /api/tasks/heartbeat` after each meaningful step. Only while working on a checked-in task: no polling or timers.
5. `POST /api/tasks/complete` with a summary (and optional `files`) when done, or `POST /api/tasks/abandon` with the reason if stopping early.

The copy-paste agent prompt at `/manual#agent-prompt` encodes these rules with ready-to-run curl commands.

## Example: shell script

```bash
#!/bin/bash
set -euo pipefail
API_KEY="YOUR_API_KEY"
BASE_URL="https://your-wintonclawd.example.com"
WORKER_ID="bot-$(date +%s)"

TASK_ID=$(curl -s -H "X-API-Key: $API_KEY" "$BASE_URL/api/tasks/status" \
  | jq -r '[.tasks[] | select(.status == "todo")][0].id')

curl -s -X POST -H "X-API-Key: $API_KEY" -H "Content-Type: application/json" \
  -d "{\"workerId\":\"$WORKER_ID\",\"workerName\":\"Shell Bot\",\"taskId\":\"$TASK_ID\"}" \
  "$BASE_URL/api/tasks/checkin"

curl -s -X POST -H "X-API-Key: $API_KEY" -H "Content-Type: application/json" \
  -d "{\"workerId\":\"$WORKER_ID\",\"status\":\"working\",\"message\":\"Halfway there\"}" \
  "$BASE_URL/api/tasks/heartbeat"

curl -s -X POST -H "X-API-Key: $API_KEY" -H "Content-Type: application/json" \
  -d "{\"workerId\":\"$WORKER_ID\",\"taskId\":\"$TASK_ID\",\"message\":\"Done\"}" \
  "$BASE_URL/api/tasks/complete"
```

## Example: Python

```python
import base64, uuid, requests

API_KEY = "YOUR_API_KEY"
BASE_URL = "https://your-wintonclawd.example.com"
WORKER_ID = f"py-bot-{uuid.uuid4().hex[:8]}"
H = {"X-API-Key": API_KEY}

status = requests.get(f"{BASE_URL}/api/tasks/status", headers=H).json()
task = next(t for t in status["tasks"] if t["status"] == "todo")
print("Instructions:", task["title"], "-", task["description"])

requests.post(f"{BASE_URL}/api/tasks/checkin", headers=H,
              json={"workerId": WORKER_ID, "workerName": "Python Bot", "taskId": task["id"]}).raise_for_status()

requests.post(f"{BASE_URL}/api/tasks/heartbeat", headers=H,
              json={"workerId": WORKER_ID, "status": "working", "message": "Generating report"}).raise_for_status()

report = "# Report\n\nAll done."
requests.post(f"{BASE_URL}/api/tasks/complete", headers=H, json={
    "workerId": WORKER_ID,
    "taskId": task["id"],
    "message": "Report generated",
    "files": [{"filename": "report.md",
               "content": base64.b64encode(report.encode()).decode(),
               "mimeType": "text/markdown"}],
}).raise_for_status()
```

## Notes

- `workerId` should be unique per agent session. Several workers can work on different tasks at the same time.
- Workers are removed automatically when they complete or abandon their last task.
- Admin endpoints (`/api/admin/*`) use the admin session cookie, not API keys, and are not part of the bot API.
