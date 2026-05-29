export type HistoryEventType =
  | "task_created"
  | "task_started"
  | "task_completed"
  | "task_failed"
  | "task_cancelled"
  | "task_retried"
  | string;

export interface HistoryEvent {
  id: string;
  timestamp: string;
  type: HistoryEventType;
  task_id?: string;
  project_id?: string;
  user_id?: string;
  actor?: "agent" | "user" | "system" | string;
  message?: string;
  data?: Record<string, unknown>;
}

export interface HistoryQuery {
  cursor?: string;
  limit?: number;
  from?: string;
  to?: string;
  type?: HistoryEventType;
  project_id?: string;
  user_id?: string;
}

export interface HistoryResponse {
  total?: number;
  next_cursor?: string | null;
  events: HistoryEvent[];
}
