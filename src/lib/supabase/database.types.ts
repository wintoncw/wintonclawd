export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// Helper type for table rows
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type TablesInsert<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update'];

// Re-export specific types for convenience
export type TaskRow = Tables<'tasks'>;
export type WorkerRow = Tables<'workers'>;
export type TaskWorkerRow = Tables<'task_workers'>;
export type WorkHistoryRow = Tables<'work_history'>;
export type DocumentRow = Tables<'documents'>;
export type BotAccessGrantRow = Tables<'bot_access_grants'>; // legacy, unused since migration 008
export type ApiKeyRow = Tables<'api_keys'>;
export type UserControlsRow = Tables<'user_controls'>;
export type ApiUsageLogRow = Tables<'api_usage_log'>;

export interface Database {
  public: {
    Tables: {
      documents: {
        Row: {
          id: string;
          user_id: string;
          task_id: string | null;
          filename: string;
          storage_path: string;
          mime_type: string;
          size_bytes: number;
          uploaded_by_worker_id: string | null;
          uploaded_by_worker_name: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          task_id?: string | null;
          filename: string;
          storage_path: string;
          mime_type: string;
          size_bytes: number;
          uploaded_by_worker_id?: string | null;
          uploaded_by_worker_name?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          task_id?: string | null;
          filename?: string;
          storage_path?: string;
          mime_type?: string;
          size_bytes?: number;
          uploaded_by_worker_id?: string | null;
          uploaded_by_worker_name?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      admin_settings: {
        Row: {
          id: string;
          password_hash: string;
          password_changed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          password_hash: string;
          password_changed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          password_hash?: string;
          password_changed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      allowed_users: {
        Row: {
          id: string;
          email: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      api_keys: {
        Row: {
          id: string;
          key: string;
          user_id: string;
          name: string;
          created_at: string;
          disabled: boolean;
          last_used_at: string | null;
        };
        Insert: {
          id?: string;
          key: string;
          user_id: string;
          name: string;
          created_at?: string;
          disabled?: boolean;
          last_used_at?: string | null;
        };
        Update: {
          id?: string;
          key?: string;
          user_id?: string;
          name?: string;
          created_at?: string;
          disabled?: boolean;
          last_used_at?: string | null;
        };
        Relationships: [];
      };
      user_controls: {
        Row: {
          email: string; // lowercase
          account_disabled: boolean;
          bot_disabled: boolean;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          email: string;
          account_disabled?: boolean;
          bot_disabled?: boolean;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          email?: string;
          account_disabled?: boolean;
          bot_disabled?: boolean;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;  // email address
          title: string;
          description: string | null;
          status: 'todo' | 'in-progress' | 'done';
          priority: 'none' | 'low' | 'medium' | 'high';
          due_date: string | null;
          order: number;
          created_at: string;
          updated_at: string;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          status?: 'todo' | 'in-progress' | 'done';
          priority?: 'none' | 'low' | 'medium' | 'high';
          due_date?: string | null;
          order?: number;
          created_at?: string;
          updated_at?: string;
          archived_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          status?: 'todo' | 'in-progress' | 'done';
          priority?: 'none' | 'low' | 'medium' | 'high';
          due_date?: string | null;
          order?: number;
          created_at?: string;
          updated_at?: string;
          archived_at?: string | null;
        };
        Relationships: [];
      };
      workers: {
        Row: {
          id: string;
          user_id: string;  // email address
          worker_id: string;
          worker_name: string;
          color: string;
          task_ids: string[];
          checked_in_at: string;
          last_heartbeat: string;
          current_status: string | null;
          is_stale: boolean;
        };
        Insert: {
          id?: string;
          user_id: string;
          worker_id: string;
          worker_name: string;
          color: string;
          task_ids?: string[];
          checked_in_at?: string;
          last_heartbeat?: string;
          current_status?: string | null;
          is_stale?: boolean;
        };
        Update: {
          id?: string;
          user_id?: string;
          worker_id?: string;
          worker_name?: string;
          color?: string;
          task_ids?: string[];
          checked_in_at?: string;
          last_heartbeat?: string;
          current_status?: string | null;
          is_stale?: boolean;
        };
        Relationships: [];
      };
      task_workers: {
        Row: {
          id: string;
          task_id: string;
          worker_id: string;
          user_id: string;  // email address
          checked_in_at: string;
          last_heartbeat: string;
          status: string | null;
        };
        Insert: {
          id?: string;
          task_id: string;
          worker_id: string;
          user_id: string;
          checked_in_at?: string;
          last_heartbeat?: string;
          status?: string | null;
        };
        Update: {
          id?: string;
          task_id?: string;
          worker_id?: string;
          user_id?: string;
          checked_in_at?: string;
          last_heartbeat?: string;
          status?: string | null;
        };
        Relationships: [];
      };
      work_history: {
        Row: {
          id: string;
          user_id: string;  // email address
          type: 'checkin' | 'heartbeat' | 'complete' | 'abandon' | 'stale';
          task_id: string | null;
          task_title: string | null;
          worker_id: string;
          worker_name: string;
          message: string | null;
          duration_ms: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: 'checkin' | 'heartbeat' | 'complete' | 'abandon' | 'stale';
          task_id?: string | null;
          task_title?: string | null;
          worker_id: string;
          worker_name: string;
          message?: string | null;
          duration_ms?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: 'checkin' | 'heartbeat' | 'complete' | 'abandon' | 'stale';
          task_id?: string | null;
          task_title?: string | null;
          worker_id?: string;
          worker_name?: string;
          message?: string | null;
          duration_ms?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      bot_access_grants: {
        Row: {
          id: string;
          user_id: string;
          granted_by: string;
          granted_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          granted_by: string;
          granted_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          granted_by?: string;
          granted_at?: string;
        };
        Relationships: [];
      };
      api_usage_log: {
        Row: {
          id: string;
          user_id: string | null;
          endpoint: string;
          method: string;
          status_code: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          endpoint: string;
          method: string;
          status_code: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          endpoint?: string;
          method?: string;
          status_code?: number;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}
