# WintonClawd Implementation Tasks

## 1. Project Setup & Dependencies

- [x] 1.1 Install core dependencies: zustand, @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities
- [x] 1.2 Install UI dependencies: lucide-react, react-markdown, remark-gfm
- [x] 1.3 Install dev dependencies: uuid, @types/uuid
- [x] 1.4 Create folder structure: components/, stores/, lib/, docs/
- [x] 1.5 Create TypeScript types in lib/types.ts (Task, BoardState interfaces)
- [x] 1.6 Create utility functions in lib/utils.ts (generateId, formatDate, etc.)

## 2. State Management (Zustand Store)

- [x] 2.1 Create taskStore.ts with initial state and actions
- [x] 2.2 Implement addTask action
- [x] 2.3 Implement updateTask action
- [x] 2.4 Implement deleteTask action
- [x] 2.5 Implement moveTask action (change status)
- [x] 2.6 Implement reorderTasks action (within column)
- [x] 2.7 Add zustand persist middleware for localStorage
- [x] 2.8 Add IndexedDB fallback handler
- [x] 2.9 Implement activityState management (idle/active)

## 3. Layout Components

- [x] 3.1 Create Header component with app title and navigation
- [x] 3.2 Create ActivityIcon component with idle state
- [x] 3.3 Add animation CSS/Tailwind for active state
- [x] 3.4 Create ThemeToggle component
- [x] 3.5 Implement dark mode with Tailwind dark: classes
- [x] 3.6 Persist theme preference to localStorage
- [x] 3.7 Update layout.tsx with Header and theme provider
- [x] 3.8 Add responsive container styles

## 4. Kanban Board Components

- [x] 4.1 Create Board.tsx container with DndContext
- [x] 4.2 Create Column.tsx with SortableContext
- [x] 4.3 Create TaskCard.tsx as draggable item
- [x] 4.4 Implement drag-and-drop between columns
- [x] 4.5 Implement drag-and-drop reordering within column
- [x] 4.6 Add visual feedback during drag (opacity, placeholder)
- [x] 4.7 Add column task count in header
- [x] 4.8 Style columns with Tailwind (responsive grid)
- [x] 4.9 Add empty state for columns

## 5. Task Management Components

- [x] 5.1 Create TaskModal component (dialog/modal)
- [x] 5.2 Create TaskForm component with all fields
- [x] 5.3 Implement task creation flow (Add Task button → modal)
- [x] 5.4 Implement task edit flow (click card → modal)
- [x] 5.5 Add priority selector with visual indicators
- [x] 5.6 Add date picker for due date
- [x] 5.7 Implement delete with confirmation dialog
- [x] 5.8 Add overdue visual indicator on task cards
- [x] 5.9 Add priority color coding on task cards

## 6. Documentation Portal

- [x] 6.1 Create /docs route and page.tsx
- [x] 6.2 Create DocsSidebar component
- [x] 6.3 Create DocsViewer component with react-markdown
- [x] 6.4 Add sample docs: README.md, progress.md, decisions.md
- [x] 6.5 Implement document navigation (sidebar → viewer)
- [x] 6.6 Add basic search functionality across docs
- [x] 6.7 Style documentation portal with Tailwind

## 7. Data Import/Export

- [x] 7.1 Create exportData function (JSON download)
- [x] 7.2 Add Export button in UI (settings/menu)
- [x] 7.3 Create importData function with validation
- [x] 7.4 Add Import button with file picker
- [x] 7.5 Add merge/replace option dialog for import
- [x] 7.6 Add error handling for invalid imports

## 8. Mobile Responsiveness

- [x] 8.1 Implement mobile column navigation (swipe or tabs)
- [x] 8.2 Adjust task card size for touch targets
- [x] 8.3 Test drag-and-drop on touch devices
- [x] 8.4 Ensure modal works on mobile viewport
- [x] 8.5 Test and fix any responsive issues

## 9. Accessibility

- [x] 9.1 Add proper ARIA labels to interactive elements
- [x] 9.2 Ensure keyboard navigation works for board
- [x] 9.3 Add focus indicators (visible focus rings)
- [x] 9.4 Test with screen reader (VoiceOver)
- [x] 9.5 Ensure color contrast meets WCAG AA

## 10. Polish & Testing

- [x] 10.1 Add loading skeleton for initial load
- [x] 10.2 Add empty board welcome message
- [x] 10.3 Test all user flows end-to-end
- [x] 10.4 Fix any bugs found during testing
- [x] 10.5 Optimize bundle size (check imports)

## 11. Deployment

- [ ] 11.1 Initialize git repository
- [ ] 11.2 Create GitHub repo (your GitHub account/winton-clawd)
- [ ] 11.3 Push initial code to GitHub
- [ ] 11.4 Connect Vercel to GitHub repo
- [ ] 11.5 Configure Vercel build settings
- [ ] 11.6 Deploy and verify production build
- [ ] 11.7 Add custom domain (optional)

## 12. Documentation Update

- [x] 12.1 Update README.md with project description
- [x] 12.2 Document local development setup
- [x] 12.3 Add feature list and screenshots
- [x] 12.4 Create PROGRESS.md with completion status
