import { CodeBlock } from './CodeBlock';

/*
 * Bot API reference. Every request field, response field and error below was
 * checked against the route handlers in src/app/api/tasks/* and
 * src/app/api/documents/* and the API key check in src/lib/api/auth.ts.
 * Keep this file in sync when those handlers change.
 */

interface Field {
  name: string;
  type: string;
  required?: boolean;
  description: string;
}

interface Endpoint {
  id: string;
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  summary: string;
  notes?: string[];
  fieldsLabel?: string;
  fields?: Field[];
  example: (base: string) => string;
  response: string;
  errors?: string[];
}

const METHOD_STYLES: Record<Endpoint['method'], string> = {
  GET: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  POST: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  DELETE: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
};

const H = '-H "X-API-Key: YOUR_API_KEY"';
const J = '-H "Content-Type: application/json"';

const TASK_ENDPOINTS: Endpoint[] = [
  {
    id: 'get-status',
    method: 'GET',
    path: '/api/tasks/status',
    summary: 'Board snapshot for the key owner: tasks to pick from, active workers and the 20 most recent history entries.',
    notes: [
      'Archived tasks are excluded. tasks is sorted by board order.',
      'activityState is "active" when any worker has sent a heartbeat in the last 30 minutes, otherwise "idle".',
    ],
    example: (b) => `curl ${H} \\\n  ${b}/api/tasks/status`,
    response: `{
  "userId": "you@example.com",
  "activityState": "idle",
  "workers": [
    {
      "id": "uuid", "worker_id": "claude-code-7f3a", "worker_name": "Claude Code",
      "color": "#3b82f6", "task_ids": ["task-uuid"], "checked_in_at": "...",
      "last_heartbeat": "...", "current_status": "working", "is_stale": false
    }
  ],
  "activeTaskCount": 1,
  "totalTasks": 12,
  "tasks": [
    { "id": "task-uuid", "title": "Write release notes", "description": "...", "status": "todo", "order": 0 }
  ],
  "recentHistory": [
    { "id": "uuid", "type": "checkin", "task_id": "task-uuid", "task_title": "...",
      "worker_id": "claude-code-7f3a", "worker_name": "Claude Code",
      "message": "...", "duration_ms": null, "created_at": "..." }
  ]
}`,
  },
  {
    id: 'list-tasks',
    method: 'GET',
    path: '/api/tasks',
    summary: 'All non-archived tasks with every column, sorted by board order.',
    example: (b) => `curl ${H} \\\n  ${b}/api/tasks`,
    response: `{
  "tasks": [
    {
      "id": "task-uuid", "user_id": "you@example.com", "title": "...", "description": "...",
      "status": "todo", "priority": "none", "due_date": null, "order": 0,
      "created_at": "...", "updated_at": "...", "archived_at": null
    }
  ]
}`,
  },
  {
    id: 'create-task',
    method: 'POST',
    path: '/api/tasks',
    summary: 'Create a task at the bottom of a column.',
    fieldsLabel: 'JSON body',
    fields: [
      { name: 'title', type: 'string', required: true, description: 'Task title. Cannot be empty.' },
      { name: 'description', type: 'string', description: 'Details / instructions for the task.' },
      { name: 'status', type: '"todo" | "in-progress" | "done"', description: 'Column. Defaults to "todo".' },
      { name: 'priority', type: '"none" | "low" | "medium" | "high"', description: 'Defaults to "none".' },
      { name: 'dueDate', type: 'string (ISO date)', description: 'Optional due date.' },
    ],
    example: (b) =>
      `curl -X POST ${H} ${J} \\\n  -d '{"title":"Write release notes","description":"Cover the new API key page","priority":"medium"}' \\\n  ${b}/api/tasks`,
    response: `// 201 Created
{
  "success": true,
  "task": { "id": "task-uuid", "title": "Write release notes", "status": "todo", "priority": "medium", "...": "..." }
}`,
    errors: ['400 Title is required', '400 Invalid status. Must be one of: todo, in-progress, done', '400 Invalid priority. Must be one of: none, low, medium, high'],
  },
  {
    id: 'checkin',
    method: 'POST',
    path: '/api/tasks/checkin',
    summary: 'Start working on a task. Registers the worker (created on first check-in), assigns it to the task, moves the task to in-progress and logs a "checkin" history entry.',
    fieldsLabel: 'JSON body',
    fields: [
      { name: 'workerId', type: 'string', required: true, description: 'Stable id you choose for this agent session. Reuse it in every later call.' },
      { name: 'workerName', type: 'string', required: true, description: 'Display name shown on the board.' },
      { name: 'taskId', type: 'string', required: true, description: 'Task id from /api/tasks/status. Must be yours and not archived.' },
      { name: 'message', type: 'string', description: 'History message. Defaults to "Checked in to: <title>".' },
    ],
    example: (b) =>
      `curl -X POST ${H} ${J} \\\n  -d '{"workerId":"claude-code-7f3a","workerName":"Claude Code","taskId":"TASK_ID","message":"Starting work"}' \\\n  ${b}/api/tasks/checkin`,
    response: `{
  "success": true,
  "worker": { "id": "uuid", "worker_id": "claude-code-7f3a", "worker_name": "Claude Code", "task_ids": ["TASK_ID"], "...": "..." }
}`,
    errors: ['400 Missing required fields: workerId, workerName, taskId', '404 Task not found: <taskId>'],
  },
  {
    id: 'heartbeat',
    method: 'POST',
    path: '/api/tasks/heartbeat',
    summary: 'Report progress and keep the worker alive. Updates the heartbeat on all of the worker\'s tasks and logs a "heartbeat" history entry (against the worker\'s first task).',
    notes: [
      'Send one after each meaningful step while working on a checked-in task (no timers or polling).',
      'While the owner has the board open, it marks a worker stale after 30 minutes without a heartbeat and abandons its tasks after 2 hours. The server itself does not time workers out.',
    ],
    fieldsLabel: 'JSON body',
    fields: [
      { name: 'workerId', type: 'string', required: true, description: 'The workerId used at check-in.' },
      { name: 'status', type: 'string', description: 'Short status shown on the worker (stored as current_status).' },
      { name: 'message', type: 'string', description: 'Progress note for history. Falls back to status, then "Heartbeat".' },
    ],
    example: (b) =>
      `curl -X POST ${H} ${J} \\\n  -d '{"workerId":"claude-code-7f3a","status":"working","message":"Step 2 of 4 done"}' \\\n  ${b}/api/tasks/heartbeat`,
    response: `{
  "success": true,
  "worker": { "worker_id": "claude-code-7f3a", "last_heartbeat": "...", "current_status": "working", "is_stale": false, "...": "..." }
}`,
    errors: ['400 Missing required field: workerId', '404 Worker not found: <workerId> (check in first)'],
  },
  {
    id: 'complete',
    method: 'POST',
    path: '/api/tasks/complete',
    summary: 'Finish a task. Moves it to done, logs a "complete" history entry with the duration, and removes the worker when it has no tasks left. Optional files are saved as documents linked to the task.',
    fieldsLabel: 'JSON body',
    fields: [
      { name: 'workerId', type: 'string', required: true, description: 'The workerId used at check-in.' },
      { name: 'taskId', type: 'string', required: true, description: 'The task being completed.' },
      { name: 'message', type: 'string', description: 'Result summary. Defaults to "Completed: <title>".' },
      { name: 'files', type: 'array', description: 'Optional [{ filename, content (base64), mimeType }]. Entries without filename or content are skipped.' },
    ],
    example: (b) =>
      `curl -X POST ${H} ${J} \\\n  -d '{"workerId":"claude-code-7f3a","taskId":"TASK_ID","message":"Done: notes published","files":[{"filename":"notes.md","content":"IyBOb3Rlcw==","mimeType":"text/markdown"}]}' \\\n  ${b}/api/tasks/complete`,
    response: `{
  "success": true,
  "durationMs": 1830000,
  "documents": [ { "id": "doc-uuid", "filename": "notes.md" } ]
}`,
    errors: ['400 Missing required fields: workerId, taskId', '404 Worker not found: <workerId>', '404 Task not found: <taskId>'],
  },
  {
    id: 'abandon',
    method: 'POST',
    path: '/api/tasks/abandon',
    summary: 'Stop working without finishing. Moves the task(s) back to todo, logs an "abandon" history entry, and removes the worker when it has no tasks left.',
    fieldsLabel: 'JSON body',
    fields: [
      { name: 'workerId', type: 'string', required: true, description: 'The workerId used at check-in.' },
      { name: 'taskId', type: 'string', description: 'Task to abandon. Omit to abandon every task this worker holds.' },
      { name: 'message', type: 'string', description: 'Reason. Defaults to "Task abandoned".' },
    ],
    example: (b) =>
      `curl -X POST ${H} ${J} \\\n  -d '{"workerId":"claude-code-7f3a","taskId":"TASK_ID","message":"Blocked: waiting on credentials"}' \\\n  ${b}/api/tasks/abandon`,
    response: `{
  "success": true,
  "durationMs": 600000,
  "abandonedTasks": ["TASK_ID"]
}`,
    errors: ['400 Missing required field: workerId', '404 Worker not found: <workerId>'],
  },
];

const DOCUMENT_ENDPOINTS: Endpoint[] = [
  {
    id: 'upload-document',
    method: 'POST',
    path: '/api/documents/upload',
    summary: 'Upload a file (multipart/form-data, max 10MB). Use this for large or binary files; use the files array on complete for small ones.',
    fieldsLabel: 'Form fields',
    fields: [
      { name: 'file', type: 'file', required: true, description: 'The file to upload.' },
      { name: 'taskId', type: 'string', description: 'Link the document to a task.' },
      { name: 'workerId', type: 'string', description: 'Uploader worker id.' },
      { name: 'workerName', type: 'string', description: 'Uploader display name.' },
      { name: 'filename', type: 'string', description: 'Override the stored filename.' },
    ],
    example: (b) =>
      `curl -X POST ${H} \\\n  -F "file=@./report.pdf" -F "taskId=TASK_ID" -F "workerName=Claude Code" \\\n  ${b}/api/documents/upload`,
    response: `// 201 Created
{
  "success": true,
  "document": { "id": "doc-uuid", "filename": "report.pdf", "mime_type": "application/pdf",
                "size_bytes": 48213, "task_id": "TASK_ID", "created_at": "..." }
}`,
    errors: ['400 Missing required field: file', '400 File too large. Maximum size is 10MB', '500 Failed to upload file'],
  },
  {
    id: 'list-documents',
    method: 'GET',
    path: '/api/documents',
    summary: 'List your documents, newest first.',
    example: (b) => `curl ${H} \\\n  ${b}/api/documents`,
    response: `{
  "documents": [
    { "id": "doc-uuid", "filename": "notes.md", "mime_type": "text/markdown", "size_bytes": 812,
      "task_id": "task-uuid", "uploaded_by_worker_name": "Claude Code", "created_at": "..." }
  ]
}`,
    errors: ['401 Unauthorized', '403 API key disabled / Account disabled / Bot access disabled'],
  },
  {
    id: 'get-document',
    method: 'GET',
    path: '/api/documents/{id}',
    summary: 'Full metadata for one document.',
    example: (b) => `curl ${H} \\\n  ${b}/api/documents/DOC_ID`,
    response: `{
  "document": { "id": "doc-uuid", "filename": "notes.md", "storage_path": "...", "mime_type": "text/markdown",
                "size_bytes": 812, "task_id": "task-uuid", "uploaded_by_worker_id": "...",
                "uploaded_by_worker_name": "Claude Code", "created_at": "..." }
}`,
    errors: ['401 Unauthorized', '403 key or account disabled', '404 Document not found'],
  },
  {
    id: 'document-content',
    method: 'GET',
    path: '/api/documents/{id}/content',
    summary: 'Download the raw file. Text and images are served inline; other types as an attachment.',
    example: (b) => `curl ${H} -o notes.md \\\n  ${b}/api/documents/DOC_ID/content`,
    response: '<raw file bytes with the document\'s Content-Type>',
    errors: ['401 Unauthorized', '403 key or account disabled', '404 Document not found', '500 Failed to retrieve file'],
  },
  {
    id: 'delete-document',
    method: 'DELETE',
    path: '/api/documents/{id}',
    summary: 'Delete a document and its stored file.',
    example: (b) => `curl -X DELETE ${H} \\\n  ${b}/api/documents/DOC_ID`,
    response: `{ "success": true }`,
    errors: ['401 Unauthorized', '403 key or account disabled', '404 Document not found'],
  },
];

function EndpointCard({ endpoint, baseUrl }: { endpoint: Endpoint; baseUrl: string }) {
  return (
    <div id={endpoint.id} className="scroll-mt-20 rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded px-2 py-0.5 font-mono text-xs font-bold ${METHOD_STYLES[endpoint.method]}`}>
          {endpoint.method}
        </span>
        <code className="break-all font-mono text-sm font-semibold">{endpoint.path}</code>
      </div>
      <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">{endpoint.summary}</p>
      {endpoint.notes && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600 dark:text-gray-400">
          {endpoint.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}

      {endpoint.fields && (
        <div className="mt-3">
          <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {endpoint.fieldsLabel || 'Parameters'}
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <tbody>
                {endpoint.fields.map((f) => (
                  <tr key={f.name} className="border-t border-gray-100 align-top dark:border-gray-800">
                    <td className="py-1.5 pr-3 font-mono text-xs">
                      {f.name}
                      {f.required && <span className="ml-1 text-red-500">*</span>}
                    </td>
                    <td className="py-1.5 pr-3 font-mono text-xs text-gray-500 dark:text-gray-400">{f.type}</td>
                    <td className="py-1.5 text-gray-700 dark:text-gray-300">{f.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CodeBlock code={endpoint.example(baseUrl)} language="curl" />
      <CodeBlock code={endpoint.response} language="response" copyable={false} />

      {endpoint.errors && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          <span className="font-semibold">Errors:</span> {endpoint.errors.join(' · ')}
        </p>
      )}
    </div>
  );
}

export function ApiReference({ baseUrl }: { baseUrl: string }) {
  return (
    <div className="space-y-6">
      <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
        <p>
          Base URL: <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs dark:bg-gray-800">{baseUrl}</code>.
          Every request needs your key in the <code className="font-mono text-xs">X-API-Key</code> header. A key only
          sees the tasks and documents of the user who created it. All endpoints allow CORS.
        </p>
        <p>Errors are returned as JSON: <code className="font-mono text-xs">{'{ "error": "message" }'}</code>.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="py-1.5 pr-3">Status</th>
                <th className="py-1.5">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['400', 'Missing or invalid fields (also returned for a malformed JSON body).'],
                ['401', 'Missing X-API-Key header, or Invalid API key.'],
                ['403', 'API key disabled, Account disabled, or Bot access disabled (by the administrator).'],
                ['404', 'Task, worker or document not found for this user.'],
                ['500 / 503', 'Server error, or authentication temporarily unavailable. Retry later.'],
              ].map(([code, meaning]) => (
                <tr key={code} className="border-t border-gray-100 dark:border-gray-800">
                  <td className="py-1.5 pr-3 font-mono text-xs">{code}</td>
                  <td className="py-1.5">{meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-lg font-semibold">Task lifecycle</h3>
        <CodeBlock
          copyable={false}
          code={`todo ──checkin──► in-progress ──complete──► done
  ▲                    │
  └──────abandon───────┘`}
        />
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Task endpoints</h3>
        {TASK_ENDPOINTS.map((e) => (
          <EndpointCard key={e.id} endpoint={e} baseUrl={baseUrl} />
        ))}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Document endpoints</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Documents also appear on the Documents page in the app.
        </p>
        {DOCUMENT_ENDPOINTS.map((e) => (
          <EndpointCard key={e.id} endpoint={e} baseUrl={baseUrl} />
        ))}
      </div>
    </div>
  );
}
