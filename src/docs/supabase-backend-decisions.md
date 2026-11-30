# Supabase Backend - Design Decisions

## Why Supabase?

Supabase was chosen for the following reasons:

1. **Open Source**: Fully open source alternative to Firebase
2. **PostgreSQL**: Industry-standard relational database with full SQL support
3. **Built-in Auth**: Authentication with multiple providers (email, OAuth)
4. **Realtime**: WebSocket-based subscriptions for live sync
5. **Row Level Security**: Database-level security policies
6. **Self-hostable**: Can be self-hosted if needed in the future
7. **Generous Free Tier**: Perfect for personal projects

## Architecture Decisions

### Hybrid Storage Strategy

We use a hybrid approach combining Supabase and localStorage:

- **Supabase** is the source of truth when online
- **localStorage** provides offline support and fast initial load
- **Zustand** manages local state and coordinates between the two

This gives us:
- ✅ Real-time sync across devices
- ✅ Offline functionality
- ✅ Fast UI responsiveness
- ✅ Data persistence

### RLS vs Application-Level Security

We use **both**:

1. **RLS policies** enforce data isolation at the database level
2. **API route auth checks** provide defense in depth
3. **Client-side checks** for UX (don't show UI for unauthorized actions)

### Realtime Strategy

- Subscribe to all user-specific changes on login
- Optimistic UI updates for immediate feedback
- Realtime subscriptions correct any drift
- Automatic reconnection handling

### Offline Queue

Pending changes are stored in localStorage with:
- UUID for deduplication
- Timestamp for ordering
- Operation type for proper replay
- Full data payload for reconstruction

## Trade-offs

### Pros
- Simple architecture, no custom backend needed
- Real-time sync out of the box
- Excellent TypeScript support
- Scales automatically

### Cons
- Supabase dependency (vendor lock-in)
- Real-time subscriptions have limits on free tier
- Complex offline/online state management

## Future Considerations

1. **Optimistic concurrency**: Currently last-write-wins; could add version fields
2. **Collaborative editing**: Could add presence API for live cursors
3. **File attachments**: Could add Supabase Storage for task attachments
