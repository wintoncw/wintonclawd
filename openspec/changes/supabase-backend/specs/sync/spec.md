# Spec: realtime-sync

## Purpose
Enable real-time synchronization of tasks, workers, and work history across all user devices using Supabase Realtime.

## Channels

### tasks channel
```typescript
// Subscribe to task changes
const tasksSubscription = supabase
  .channel('tasks')
  .on('postgres_changes', 
    { 
      event: '*', 
      schema: 'public', 
      table: 'tasks',
      filter: `user_id=eq.${userId}`
    }, 
    (payload) => {
      // Handle INSERT, UPDATE, DELETE
      handleTaskChange(payload);
    }
  )
  .subscribe();
```

Events handled:
- INSERT: Add new task to store
- UPDATE: Update task in store
- DELETE: Remove task from store

### workers channel
```typescript
const workersSubscription = supabase
  .channel('workers')
  .on('postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'workers',
      filter: `user_id=eq.${userId}`
    },
    (payload) => {
      handleWorkerChange(payload);
    }
  )
  .subscribe();
```

### work_history channel
```typescript
const historySubscription = supabase
  .channel('work_history')
  .on('postgres_changes',
    {
      event: 'INSERT',
      schema: 'public',
      table: 'work_history',
      filter: `user_id=eq.${userId}`
    },
    (payload) => {
      addHistoryEntry(payload.new);
    }
  )
  .subscribe();
```

## Store Integration

```typescript
// In taskStore.ts
subscribeToRealtime: (userId: string) => {
  const subscriptions = [
    supabase.channel('tasks')...
    supabase.channel('workers')...
    supabase.channel('work_history')...
  ];
  
  return () => {
    subscriptions.forEach(sub => sub.unsubscribe());
  };
}
```

## Conflict Resolution

Since all changes go through Supabase, conflicts are handled by:
1. Last-write-wins (based on updated_at)
2. Optimistic UI updates (immediate local update)
3. Real-time correction (if server state differs)

## Reconnection

Supabase Realtime automatically handles:
- WebSocket reconnection
- Missed event replay (if within retention window)
- Token refresh for auth
