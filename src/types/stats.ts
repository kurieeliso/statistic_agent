// Shapes are intentionally permissive: some breakdowns may be empty objects
// or arrays before data exists.

export type NumberMap = Record<string, number>;
export type UnknownMap = Record<string, unknown>;

export interface TokenStats {
  input?: number;
  output?: number;
  cache_creation?: number;
  cache_read?: number;
  cache_hit_ratio?: number;
  by_model?: NumberMap | UnknownMap | number;
  by_project?: NumberMap | UnknownMap | number;
  by_user?: NumberMap | UnknownMap | number;
  by_provider?: NumberMap | UnknownMap | number;
}

export interface TaskTypeBreakdown {
  simple?: number;
  complex?: number;
  [key: string]: number | undefined;
}

export interface TaskStatusBreakdown {
  queued?: number;
  processing?: number;
  completed?: number;
  failed?: number;
  cancelled?: number;
  [key: string]: number | undefined;
}

export interface TaskStatsBlock {
  total?: number;
  completed?: number;
  failed?: number;
  queued?: number;
  processing?: number;
  cancelled?: number;
  by_status?: TaskStatusBreakdown;
  by_project?: NumberMap | UnknownMap | number;
  by_type?: TaskTypeBreakdown;
  avg_iterations?: number;
}

/** Alias for backward compatibility with components that imported TaskStats from stats. */
export type TaskStats = TaskStatsBlock;

export type BalanceSource =
  | "live"
  | "live-no-budget"
  | "fallback"
  | "not_configured"
  | "error";

export type SpentSource = "cost_report" | "local-fallback" | null;

export interface ProviderBalance {
  balance?: number | null;
  spent?: number;
  budget?: number | null;
  currency?: string;
  source?: BalanceSource;
  spent_source?: SpentSource;
  last_updated?: string;
  organization?: {
    id?: string;
    name?: string;
    created_at?: string;
  } | null;
  rate_limits?: unknown[];
  error?: string | null;
}

export interface FinancialStats {
  balance?: number;
  spent?: number;
  budget?: number;
  currency?: string;
  by_model?: NumberMap | UnknownMap | number;
  by_provider?: NumberMap | UnknownMap | number;
  balances_by_provider?: Record<string, ProviderBalance>;
  last_updated?: string;
}

export interface UserStats {
  user_id?: string;
  id?: string;
  name?: string | null;
  email?: string | null;
  tasks?: number;
  tasks_total?: number;
  completed?: number;
  failed?: number;
  tokens?: number;
  spent?: number;
  last_active?: string;
  [key: string]: unknown;
}

export interface TimelinePoint {
  timestamp?: string;
  date?: string;
  time?: string;
  tasks?: number;
  tokens?: number;
  cost?: number;
  completed?: number;
  failed?: number;
  [key: string]: unknown;
}

export interface HourlyActivityPoint {
  hour?: number | string;
  timestamp?: string;
  tasks?: number;
  tokens?: number;
  [key: string]: unknown;
}

export interface StatsResponse {
  tokens?: TokenStats;
  tasks?: TaskStatsBlock;
  users?: UserStats[];
  financial?: FinancialStats;
  timeline?: TimelinePoint[];
  hourly_activity?: HourlyActivityPoint[];
}

export interface StatsFilters {
  start_date?: string;
  end_date?: string;
  project_id?: string;
  user_id?: string;
}

export type SocketStatus = "connecting" | "connected" | "reconnecting" | "disconnected";
