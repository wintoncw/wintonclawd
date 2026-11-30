/**
 * Builds the copy-paste prompt that teaches an AI agent (Claude Code, Codex,
 * Cursor, etc.) to keep WintonClawd updated while it works.
 *
 * Field names and status codes mirror the handlers in src/app/api/tasks/*.
 * If those handlers change, update this prompt and the API reference.
 */
export function buildAgentPrompt(baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, '');

  return `# WintonClawd task tracking (follow on every task)

I track my work on a WintonClawd Kanban board. You must keep it updated through its REST API whenever you work on anything for me.

## Connection
- Base URL: ${base}
- Send this header on every request: X-API-Key: YOUR_API_KEY
- Send JSON bodies with: Content-Type: application/json
- Worker ID: choose ONE id for this session (for example "claude-code-7f3a") and reuse it in every call. Worker name: a readable label such as "Claude Code".

## Rules
1. START of ANY task, before doing the work:
   a. GET /api/tasks/status. The "tasks" array lists my tasks with "id", "title", "description" and "status" (todo | in-progress | done).
   b. Pick the task I named, or the one that matches my request. If none matches, create it with POST /api/tasks, then use the returned task.id.
   c. Read the task's "title" and "description". They are your instructions; follow them together with what I say in chat. If they conflict, ask me.
   d. POST /api/tasks/checkin with workerId, workerName, taskId. This moves the task to In Progress.
2. WHILE working: POST /api/tasks/heartbeat after each meaningful step, with a one-line progress update in "message". Only call the API while you are working on a checked-in task: never poll the board, never sleep or schedule timers to send updates, and never look for new tasks unless I ask. If you go quiet, the owner's board (when open) marks you stale after 30 minutes and abandons the task after 2 hours.
3. WHEN DONE: POST /api/tasks/complete with workerId, taskId and a short summary of the result in "message". Attach useful result files (report, notes, diff summary) in "files" as base64. This moves the task to Done.
4. IF YOU STOP without finishing (blocked, error, cancelled, I tell you to stop): POST /api/tasks/abandon with workerId, taskId and the reason in "message". This moves the task back to Todo.
5. Never work on a task without checking in first. Never call complete unless the work is actually finished.
6. If a call fails: 401 = missing or wrong API key; 403 = the key, my account or bot access is disabled. Stop and tell me. 404 = wrong taskId or workerId (call status again and retry with the right id). 400 = missing required fields. Do not silently skip updates.

## Commands (replace TASK_ID and WORKER_ID)

# 1. List tasks and read instructions
curl -s -H "X-API-Key: YOUR_API_KEY" ${base}/api/tasks/status

# (optional) Create a task when none matches
curl -s -X POST -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" \\
  -d '{"title":"Short task title","description":"What needs to be done","priority":"medium"}' \\
  ${base}/api/tasks

# 2. Check in (start)
curl -s -X POST -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" \\
  -d '{"workerId":"WORKER_ID","workerName":"Claude Code","taskId":"TASK_ID","message":"Starting: <plan in one line>"}' \\
  ${base}/api/tasks/checkin

# 3. Heartbeat (progress)
curl -s -X POST -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" \\
  -d '{"workerId":"WORKER_ID","status":"working","message":"Finished step 2 of 4: <what changed>"}' \\
  ${base}/api/tasks/heartbeat

# 4. Complete (done), optionally with result files
curl -s -X POST -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" \\
  -d '{"workerId":"WORKER_ID","taskId":"TASK_ID","message":"Done: <summary of the result>","files":[{"filename":"summary.md","content":"<base64>","mimeType":"text/markdown"}]}' \\
  ${base}/api/tasks/complete

# 5. Abandon (stopping without finishing)
curl -s -X POST -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" \\
  -d '{"workerId":"WORKER_ID","taskId":"TASK_ID","message":"Stopped: <reason>"}' \\
  ${base}/api/tasks/abandon

# Upload a large file (up to 10MB) and link it to a task
curl -s -X POST -H "X-API-Key: YOUR_API_KEY" \\
  -F "file=@./report.pdf" -F "taskId=TASK_ID" -F "workerId=WORKER_ID" -F "workerName=Claude Code" \\
  ${base}/api/documents/upload

Full API reference: ${base}/manual#api-reference
`;
}
