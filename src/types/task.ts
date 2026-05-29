export type TaskStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled";

export type TaskStage =
  | "planning"
  | "analyzing"
  | "tool_use"
  | "applying_changes"
  | "testing"
  | "committing"
  | "committed"
  | string
  | null;

export interface TaskTokenUsage {
  input?: number;
  output?: number;
  /** Cache write tokens. */
  create?: number;
  /** Cache read tokens. */
  read?: number;
  [key: string]: number | undefined;
}

export interface TaskSource {
  type: "jira" | "trello" | "gitlab" | "manual" | "custom" | string;
  external_id?: string;
  url?: string;
  [key: string]: unknown;
}

export interface TaskResult {
  gitlab_mr_url?: string | null;
  comment_url?: string | null;
  card_url?: string | null;
  files_changed?: number;
  summary?: string;
  [key: string]: unknown;
}

export interface IterationToolCall {
  tool: string;
  args?: Record<string, unknown>;
  ok?: boolean;
  result?: unknown;
}

export interface TaskIteration {
  n: number;
  stage: string;
  started_at?: string;
  duration_ms?: number;
  tokens?: TaskTokenUsage;
  cost?: number;
  tool_calls?: IterationToolCall[];
}

export interface TaskRecord {
  id: string;
  /** Some payloads still use task_id; keep optional alias for backward compat. */
  task_id?: string;
  title?: string;
  description?: string;
  status: TaskStatus;
  stage?: TaskStage;
  type?: string;
  iteration?: number;
  iterations?: TaskIteration[];
  max_iterations?: number;

  project_id?: string | null;
  user_id?: string | null;

  source?: TaskSource;

  provider?: string | null;
  model?: string | null;

  tokens?: TaskTokenUsage | number;
  cost?: number;

  result?: TaskResult;
  error?: string | null;

  created_at?: string;
  started_at?: string | null;
  updated_at?: string;
  completed_at?: string | null;
  duration_ms?: number | null;

  celery_task_id?: string;
  [key: string]: unknown;
}

export interface TasksResponse {
  total?: number;
  limit?: number;
  offset?: number;
  tasks?: TaskRecord[];
}

export interface TaskQuery {
  status?: TaskStatus | "all";
  project_id?: string;
  user_id?: string;
  provider?: string;
  model?: string;
  limit?: number;
  offset?: number;
}

export interface ManualTaskResponse {
  id: string;
  status: TaskStatus;
  celery_task_id?: string;
}

export interface TaskWsEvent {
  type:
    | "task_created"
    | "task_updated"
    | "task_completed"
    | "task_failed"
    | "task_cancelled"
    | string;
  task: TaskRecord;
}

/** Helpers */
export function totalTaskTokens(t: TaskRecord): number {
  const tk = t.tokens;
  if (typeof tk === "number") return tk;
  if (!tk) return 0;
  return (tk.input ?? 0) + (tk.output ?? 0) + (tk.create ?? 0) + (tk.read ?? 0);
}
