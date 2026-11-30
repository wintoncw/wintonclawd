## Why

Winton needs a personal task management system that integrates with Clawdbot. Currently there's no central place to track tasks, view project progress, and maintain documentation. A Kanban board integrated with Clawdbot would allow automated task logging, real-time updates, and persistent documentation — all accessible from a single web app.

## What Changes

- Build a new Kanban board application from scratch
- Create drag-and-drop task management with Todo/In Progress/Done columns
- Add todo list functionality with priorities and due dates
- Include an animated working indicator (shows system activity)
- Create an integrated documentation portal
- Implement local storage persistence (no backend initially)
- Prepare for Clawdbot integration (task logging via API)

## Capabilities

### New Capabilities
- `kanban-board`: Core Kanban board with columns (Todo, In Progress, Done), drag-and-drop task cards, task CRUD operations
- `task-management`: Task creation, editing, deletion with fields for title, description, priority, due date, status
- `activity-indicator`: Animated icon in top-left corner showing active/idle state
- `documentation-portal`: In-app documentation viewer for project docs, progress tracking, decisions
- `local-storage`: Browser-based persistence using LocalStorage with IndexedDB fallback
- `ui-layout`: Responsive layout with Tailwind CSS, dark/light mode support

### Modified Capabilities
<!-- None - this is a greenfield project -->

## Impact

- **Code**: Complete new Next.js 14+ application with TypeScript
- **Dependencies**: 
  - React DnD or similar for drag-drop
  - Lucide React for icons
  - Zustand for state management (optional)
  - Tailwind CSS (already installed)
- **Deployment**: Vercel via GitHub (your GitHub account/winton-clawd)
- **Integration Points**: Future Clawdbot webhook for automated task logging
