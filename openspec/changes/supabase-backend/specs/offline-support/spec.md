# Spec: offline-support

## Purpose
Maintain app functionality when offline by using localStorage as a fallback, then sync when reconnected.

## Strategy

### Detection
```typescript
const isOnline = () => navigator.onLine;

window.addEventListener('online', () => syncPendingChanges());
window.addEventListener('offline', () => enterOfflineMode());
```

### Pending Sync Queue

Track items needing sync:
```typescript
interface PendingSync {
  id: string;
  table: 'tasks' | 'workers' | 'work_history';
  operation: 'insert' | 'update' | 'delete';
  data: unknown;
  timestamp: string;
}

// Stored in localStorage key: 'winton-pending-sync'
```

### Store Implementation

```typescript
// When making changes
set((state) => {
  const newState = { ... };
  
  if (!isOnline()) {
    // Add to pending sync
    const pending = getPendingSync();
    pending.push({
      id: generateId(),
      table: 'tasks',
      operation: 'insert',
      data: newTask,
      timestamp: now
    });
    savePendingSync(pending);
  }
  
  return newState;
});
```

### Sync Function

```typescript
async function syncPendingChanges() {
  const pending = getPendingSync();
  if (pending.length === 0) return;
  
  for (const item of pending) {
    try {
      switch (item.table) {
        case 'tasks':
          await syncTask(item);
          break;
        case 'workers':
          await syncWorker(item);
          break;
        case 'work_history':
          await syncHistory(item);
          break;
      }
      removeFromPending(item.id);
    } catch (error) {
      console.error('Sync failed for item:', item, error);
      // Keep in pending for retry
    }
  }
}
```

### Local Storage Keys

- `winton-clawd-tasks`: Main store cache (existing)
- `winton-pending-sync`: Pending sync queue
- `winton-last-sync`: Last successful sync timestamp

### UI Indicators

- Show offline badge in header when disconnected
- Show "Syncing..." indicator during sync
- Show "X changes pending" when offline
