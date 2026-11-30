## Context

Building WintonClawd, a personal task management application integrated with Clawdbot. This is a greenfield Next.js 14+ project with TypeScript and Tailwind CSS already scaffolded at `~/Development/WintonClawdbot/`. The app needs to work standalone initially with browser storage, with future Clawdbot API integration planned.

**Current State:**
- Next.js 14+ project initialized with App Router
- Tailwind CSS configured
- TypeScript enabled
- No application code beyond boilerplate

**Constraints:**
- No backend initially — browser storage only
- Must work on mobile (Winton uses WhatsApp to interact with Clawdbot)
- Deployment target: Vercel via GitHub

## Goals / Non-Goals

**Goals:**
- Fully functional Kanban board with drag-and-drop
- Persistent task storage in browser
- Responsive design (desktop, tablet, mobile)
- Documentation portal for project tracking
- Activity indicator for future Clawdbot integration
- Clean, accessible UI with dark mode support

**Non-Goals:**
- Backend/API (phase 2)
- Multi-user/collaboration features
- Real-time sync across devices
- Clawdbot webhook integration (phase 2)
- Authentication/login

## Decisions

### 1. State Management: Zustand
**Decision:** Use Zustand for global state management.
**Rationale:** Lightweight, minimal boilerplate, works well with React hooks. Redux is overkill for this scope. Context API alone would require more manual optimization.
**Alternatives Considered:**
- Redux Toolkit — Too heavy for single-user app
- React Context — Less optimized for frequent updates
- Jotai — Good but Zustand has better persistence middleware

### 2. Drag and Drop: @dnd-kit
**Decision:** Use @dnd-kit/core and @dnd-kit/sortable for drag-and-drop.
**Rationale:** Modern, accessible, tree-shakeable, excellent touch support. Better maintained than react-beautiful-dnd (deprecated).
**Alternatives Considered:**
- react-beautiful-dnd — Deprecated, no longer maintained
- react-dnd — Lower-level, more boilerplate
- Native HTML5 DnD — Poor mobile support

### 3. Storage: localStorage + zustand/middleware
**Decision:** Use Zustand's persist middleware with localStorage, fallback to IndexedDB.
**Rationale:** Zustand's persist middleware handles serialization automatically. localStorage is sufficient for task data volume.
**Alternatives Considered:**
- Raw localStorage — More manual work
- IndexedDB only — More complex API for simple data
- Dexie.js — Adds dependency, overkill for v1

### 4. Icons: Lucide React
**Decision:** Use Lucide React for all icons.
**Rationale:** Tree-shakeable, consistent style, active maintenance, TypeScript support.
**Alternatives Considered:**
- Heroicons — Good but smaller set
- React Icons — Bundle size concerns
- Custom SVGs — More work

### 5. Markdown Rendering: react-markdown
**Decision:** Use react-markdown with remark-gfm for documentation portal.
**Rationale:** Standard solution, supports GFM (tables, checkboxes), customizable.
**Alternatives Considered:**
- marked — Less React-native
- MDX — Overkill for static docs display

### 6. Project Structure
```
src/
├── app/
│   ├── page.tsx              # Main Kanban board
│   ├── docs/
│   │   └── page.tsx          # Documentation portal
│   ├── layout.tsx            # Root layout with header
│   └── globals.css           # Tailwind imports
├── components/
│   ├── board/
│   │   ├── Board.tsx         # Kanban board container
│   │   ├── Column.tsx        # Single column
│   │   └── TaskCard.tsx      # Draggable task card
│   ├── task/
│   │   ├── TaskModal.tsx     # Create/edit modal
│   │   └── TaskForm.tsx      # Form fields
│   ├── docs/
│   │   ├── DocsSidebar.tsx   # Navigation sidebar
│   │   └── DocsViewer.tsx    # Markdown renderer
│   ├── layout/
│   │   ├── Header.tsx        # App header
│   │   ├── ActivityIcon.tsx  # Animated indicator
│   │   └── ThemeToggle.tsx   # Dark/light switch
│   └── ui/
│       └── ...               # Shared UI components
├── stores/
│   └── taskStore.ts          # Zustand store with persistence
├── lib/
│   ├── types.ts              # TypeScript types
│   └── utils.ts              # Utility functions
└── docs/                      # Markdown documentation files
    ├── progress.md
    ├── decisions.md
    └── README.md
```

### 7. Data Model
```typescript
interface Task {
  id: string;                    // UUID
  title: string;                 // Required
  description?: string;          // Optional
  status: 'todo' | 'in-progress' | 'done';
  priority: 'none' | 'low' | 'medium' | 'high';
  dueDate?: string;              // ISO date string
  order: number;                 // Position within column
  createdAt: string;             // ISO timestamp
  updatedAt: string;             // ISO timestamp
}

interface BoardState {
  tasks: Task[];
  isLoading: boolean;
  activityState: 'idle' | 'active';
}
```

## Risks / Trade-offs

**[Risk] localStorage size limit (5-10MB)**
→ Mitigation: For typical task counts (<1000), well under limit. Add export/import for data backup. Future: Move to IndexedDB if needed.

**[Risk] No cross-device sync**
→ Mitigation: Out of scope for v1. Export/import allows manual transfer. Phase 2 will add Clawdbot sync.

**[Risk] Mobile drag-and-drop UX**
→ Mitigation: @dnd-kit has good touch support. Test on actual devices. Add swipe navigation as fallback.

**[Risk] Browser data loss (clear cache)**
→ Mitigation: Prominent export feature, reminder in UI. Future: Clawdbot backup integration.

## Migration Plan

1. **Phase 1 (This Change):** Build standalone app with browser storage
2. **Deployment:** Push to GitHub (your GitHub account/winton-clawd), connect Vercel
3. **Phase 2 (Future):** Add Clawdbot webhook for automated task logging
4. **Rollback:** N/A (greenfield project)

## Open Questions

1. **Exact animation for activity indicator?** — Spinning gear? Pulsing dot? (Can decide during implementation)
2. **Documentation file format?** — Store in repo as .md files or in localStorage? (Recommend: repo files for now)
3. **GitHub repo name confirmation?** — `winton-clawd` under `your GitHub account` org?
