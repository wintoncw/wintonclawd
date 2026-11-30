# Architecture Decisions

## State Management: Zustand
Lightweight, minimal boilerplate, works with React hooks. Persist middleware handles localStorage automatically.

## Drag and Drop: @dnd-kit
Modern, accessible, tree-shakeable, excellent touch support. Replaces deprecated react-beautiful-dnd.

## Storage: Supabase + localStorage (Hybrid)
- **Supabase**: PostgreSQL database with real-time sync, multi-user support
- **localStorage**: Offline fallback, fast initial load
- **Zustand**: Coordinates between Supabase and localStorage

## Authentication: Supabase Auth
Built-in auth with email/password and OAuth providers (GitHub). JWT tokens with automatic refresh.

## Database: PostgreSQL via Supabase
Row Level Security (RLS) policies ensure user data isolation. Realtime subscriptions enable live sync.

## Icons: Lucide React
Tree-shakeable, consistent style, TypeScript support.

## Markdown: react-markdown + remark-gfm
Standard solution for rendering markdown with GitHub Flavored Markdown support.

## Multi-User Support
Added in Feb 2026:
- User accounts with Supabase Auth
- RLS policies for data isolation
- Real-time sync across devices
- Offline support with localStorage fallback
- Workers and task assignments per user
