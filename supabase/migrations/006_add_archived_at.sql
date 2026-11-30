-- Add archived_at column for soft-delete (archive) support
ALTER TABLE tasks ADD COLUMN archived_at TIMESTAMPTZ DEFAULT NULL;

-- Index for efficient queries filtering by user and archive status
CREATE INDEX idx_tasks_user_archived ON tasks (user_id, archived_at);
