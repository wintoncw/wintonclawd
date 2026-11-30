# Clawdbot Integration Tasks

## 1. Data Model & Types

- [x]1.1 Add Worker interface to lib/types.ts
- [x]1.2 Add WorkHistoryEntry interface to lib/types.ts
- [x]1.3 Update Task interface with assignedWorkers field
- [x]1.4 Add activity states enum (idle, active, success, warning, error)
- [x]1.5 Add stale threshold constant (30 min default)

## 2. Zustand Store Extensions

- [x]2.1 Add workers Map to taskStore
- [x]2.2 Add workHistory array to taskStore
- [x]2.3 Implement addWorker action
- [x]2.4 Implement updateWorkerHeartbeat action
- [x]2.5 Implement removeWorker action
- [x]2.6 Implement assignWorkerToTask action
- [x]2.7 Implement unassignWorkerFromTask action
- [x]2.8 Implement addHistoryEntry action
- [x]2.9 Implement markWorkerStale action
- [x]2.10 Ensure workers and history persist to localStorage

## 3. API Routes

- [x]3.1 Create /api/tasks/checkin/route.ts POST handler
- [x]3.2 Create /api/tasks/heartbeat/route.ts POST handler
- [x]3.3 Create /api/tasks/complete/route.ts POST handler
- [x]3.4 Create /api/tasks/abandon/route.ts POST handler
- [x]3.5 Create /api/tasks/status/route.ts GET handler
- [x]3.6 Add request validation for all routes
- [x]3.7 Add error handling and appropriate status codes
- [x]3.8 Add CORS headers for local development

## 4. Activity Icon Enhancement

- [x]4.1 Update ActivityIcon with multi-state animations
- [x]4.2 Add idle state styling (gray, static)
- [x]4.3 Add active state styling (blue, spinning, badge count)
- [x]4.4 Add success state animation (green flash, 2s)
- [x]4.5 Add warning state styling (yellow/orange, spinning)
- [x]4.6 Add error state animation (red flash, 2s)
- [x]4.7 Make icon clickable to toggle panel

## 5. Activity Panel Component

- [x]5.1 Create ActivityPanel.tsx dropdown component
- [x]5.2 Display list of active workers
- [x]5.3 Show worker name, task title, duration for each
- [x]5.4 Show current status message if present
- [x]5.5 Show stale warning indicator for stale workers
- [x]5.6 Add "No active workers" empty state
- [x]5.7 Add click-outside to close
- [x]5.8 Style panel with Tailwind (dark mode support)

## 6. Task Card Updates

- [x]6.1 Update TaskCard to show assigned workers
- [x]6.2 Add "working" indicator (pulsing border or badge)
- [x]6.3 Display worker name on active tasks
- [x]6.4 Show worker status message on card
- [x]6.5 Add stale warning indicator on stale tasks
- [x]6.6 Handle multiple workers display

## 7. Work History Components

- [x]7.1 Create HistoryLog.tsx component
- [x]7.2 Create HistoryEntry.tsx component
- [x]7.3 Display chronological list of events
- [x]7.4 Show timestamp, type, worker, task, message for each
- [x]7.5 Add type filter (checkin/complete/abandon/stale)
- [x]7.6 Add worker filter
- [x]7.7 Add task filter (for task-specific history view)
- [x]7.8 Add "View History" link on task cards
- [x]7.9 Add History tab/page in navigation
- [x]7.10 Style with Tailwind (dark mode support)

## 8. Heartbeat Monitor

- [x]8.1 Create lib/heartbeat.ts with monitoring logic
- [x]8.2 Implement checkStaleWorkers function
- [x]8.3 Set up 5-minute interval in app layout
- [x]8.4 Mark workers as stale when threshold exceeded
- [x]8.5 Create history entry for stale events
- [x]8.6 Implement optional auto-abandon (2 hour threshold)
- [x]8.7 Add stale threshold to app config/constants

## 9. Integration Helpers

- [x]9.1 Create helper function for Clawdbot to call check-in
- [x]9.2 Create helper function for heartbeat with status
- [x]9.3 Create helper function for task completion
- [x]9.4 Document API endpoints in README
- [x]9.5 Add example curl commands for testing

## 10. Testing & Polish

- [x]10.1 Test check-in flow end-to-end
- [x]10.2 Test heartbeat updates in UI
- [x]10.3 Test completion flow with history
- [x]10.4 Test stale detection and warning display
- [x]10.5 Test multi-worker scenarios
- [x]10.6 Test manual override (drag task while worker assigned)
- [x]10.7 Ensure dark mode works for all new components
- [x]10.8 Mobile responsive for activity panel and history

## 11. Deployment & Docs

- [x]11.1 Commit changes to git
- [x]11.2 Push to GitHub
- [x]11.3 Verify Vercel deployment
- [x]11.4 Update project documentation
- [x]11.5 Test API routes on production
