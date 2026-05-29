export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogType =
  | "model_request"
  | "model_response"
  | "tool_call"
  | "tool_result"
  | "agent_done"
  | "git_action"
  | "error"
  | string;

/** Tokens reported per iteration / per task. */
export interface LogTokens {
  input?: number;
  output?: number;
  create?: number;
  read?: number;
  [key: string]: number | undefined;
}

/** Per-event `data` shapes — see backend spec. All fields optional so unknown
 *  events still render. */

export interface ModelRequestData {
  model?: string;
  messages_count?: number;
  max_tokens?: number;
  [key: string]: unknown;
}

export interface ModelResponseData {
  /** Full assistant text (may be empty if the model only requested tools). */
  text?: string;
  tokens?: LogTokens;
  stop_reason?: string;
  /** Names of tools the model plans to call. */
  tool_uses?: string[];
  duration_ms?: number;
  cost?: number;
  [key: string]: unknown;
}

export interface ToolCallData {
  tool?: string;
  args?: Record<string, unknown>;
  [key: string]: unknown;
}

export type ToolResultKind =
  | "file"
  | "list_dir"
  | "grep"
  | "bash"
  | "write_file"
  | string;

export interface ToolResultPayload {
  kind?: ToolResultKind;
  text?: string;
  truncated?: boolean;
  line_count?: number;
  exit_code?: number;
  stdout?: string;
  stderr?: string;
  [key: string]: unknown;
}

export interface ToolResultData {
  tool?: string;
  ok?: boolean;
  duration_ms?: number;
  args?: Record<string, unknown>;
  result?: ToolResultPayload;
  [key: string]: unknown;
}

export interface AgentDoneData {
  summary?: string;
  iterations?: number;
  tokens?: LogTokens;
  cost?: number;
  model?: string;
  [key: string]: unknown;
}

export interface LogEntry {
  /** Redis Stream ID — usable as cursor. */
  id: string;
  timestamp: string;
  level: LogLevel;
  stage?: string;
  iteration?: number | "" | string;
  type: LogType;
  message: string;
  data?:
    | ModelRequestData
    | ModelResponseData
    | ToolCallData
    | ToolResultData
    | AgentDoneData
    | Record<string, unknown>;
}

export interface TaskLogsResponse {
  task_id?: string;
  next_cursor?: string | null;
  entries: LogEntry[];
}
