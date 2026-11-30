## Context

WintonClawd has a basic activity indicator but no actual integration with Clawdbot. This change adds a full API layer and real-time tracking so Clawdbot (and sub-agents like Claude Code) can check-in to tasks, send status updates, and the UI reflects all active work.

**Current State:**
- ActivityIcon exists but only toggles idle/active based on local state
- No API routes exist
- No worker tracking or history

**Constraints:**
- Must work without backend initially (localStorage for state)
- API routes via Next.js API routes (serverless)
- State shared via Zustand store
- Must support multiple concurrent workers

## Goals / Non-Goals

**Goals:**
- REST API for check-in, heartbeat, complete, abandon, status
- Multi-worker tracking with unique IDs and names
- Enhanced activity indicator with expandable panel
- Work history log with filtering
- Heartbeat monitoring with stale detection
- Visual feedback on task cards for active work

**Non-Goals:**
- Real-time WebSocket (use polling for now)
- Authentication/authorization (trusted local agents)
- Backend database (localStorage first)
- Push notifications

## Decisions

### 1. API Routes Location
**Decision:** Use Next.js App Router API routes at `/app/api/tasks/[action]/route.ts`
**Rationale:** Built-in, no extra server needed, works on Vercel
**Alternatives:**
- Express server — Adds complexity
- tRPC — Overkill for simple CRUD

### 2. State Management
**Decision:** Extend Zustand store with workers and workHistory slices
**Rationale:** Already using Zustand, persist middleware handles localStorage
**Structure:**
```typescript
interface WorkerState {
  workers: Map<string, Worker>;
  workHistory: WorkHistoryEntry[];
  staleThresholdMs: number;
}
```

### 3. Worker Identification
**Decision:** Use `workerId` (unique, stable) + `workerName` (human-readable)
**Examples:**
- `{ workerId: "clawdbot-main", workerName: "Jason" }`
- `{ workerId: "claude-code-winton-clawd", workerName: "Claude Code (winton-clawd)" }`
- `{ workerId: "subagent-abc123", workerName: "Research Agent" }`

### 4. Heartbeat Monitoring
**Decision:** Client-side interval (5 min) + API call to check stale
**Rationale:** No backend needed, works with localStorage
**Flow:**
1. UI runs `setInterval` every 5 minutes
2. Checks all workers' `lastHeartbeat` against threshold (30 min)
3. Marks workers as `isStale: true` if exceeded
4. Optionally auto-abandons after 2 hours

### 5. Activity Icon Animation
**Decision:** CSS animations with Tailwind + Lucide icons
**States:**
- Idle: `<Settings className="text-gray-400" />`
- Active: `<Settings className="animate-spin text-blue-500" />` + badge
- Success: `<CheckCircle className="text-green-500 animate-pulse" />` (2s)
- Warning: `<Settings className="animate-spin text-yellow-500" />`
- Error: `<XCircle className="text-red-500 animate-pulse" />` (2s)

### 6. Data Model Updates
```typescript
interface Worker {
  workerId: string;
  workerName: string;
  taskIds: string[];           // Multi-task support
  checkedInAt: string;
  lastHeartbeat: string;
  currentStatus?: string;      // "Running tests..."
  isStale: boolean;
}

interface WorkHistoryEntry {
  id: string;
  type: 'checkin' | 'heartbeat' | 'complete' | 'abandon' | 'stale';
  taskId: string;
  taskTitle: string;
  workerId: string;
  workerName: string;
  timestamp: string;
  message?: string;            // Status or summary
  durationMs?: number;         // For completions
}

// Task updates
interface Task {
  // ... existing fields
  assignedWorkers: {
    workerId: string;
    workerName: string;
    checkedInAt: string;
    lastHeartbeat: string;
    status?: string;
  }[];
}
```

### 7. Project Structure Additions
```
src/
├── app/
│   └── api/
│       └── tasks/
│           ├── checkin/route.ts
│           ├── heartbeat/route.ts
│           ├── complete/route.ts
│           ├── abandon/route.ts
│           └── status/route.ts
├── components/
│   ├── layout/
│   │   ├── ActivityIcon.tsx     # Enhanced
│   │   └── ActivityPanel.tsx    # New dropdown
│   └── history/
│       ├── HistoryLog.tsx       # New
│       └── HistoryEntry.tsx     # New
├── stores/
│   └── taskStore.ts             # Extended with workers, history
└── lib/
    ├── types.ts                 # Extended
    └── heartbeat.ts             # New: monitoring logic
```

## Risks / Trade-offs

**[Risk] No real persistence**
→ Mitigation: localStorage works for single-browser. Phase 2 can add Supabase or similar.

**[Risk] Polling vs real-time**
→ Mitigation: 5-min poll is sufficient for heartbeat monitoring. Clawdbot calls API proactively.

**[Risk] State sync across tabs**
→ Mitigation: Zustand persist uses localStorage events for cross-tab sync.

**[Risk] API routes on serverless**
→ Mitigation: Next.js API routes read/write to client-side store via shared module. For true multi-client, need database.

## Open Questions

1. **Animated GIF vs CSS animation?** — Recommend CSS (lighter, controllable). GIF if specific branding needed.
2. **History retention?** — Keep last 100 entries? Or all? (Recommend: keep all, paginate in UI)
3. **Worker avatars?** — Should workers have icons/colors? (Recommend: auto-assign colors, optional custom icon)
