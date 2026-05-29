import type { BalanceSource } from "./stats";

export type ProviderStatus = "ok" | "degraded" | "down" | "not_configured" | "error";

export type SpentSource = "cost_report" | "local-fallback" | null;

export interface ProviderEntry {
  id: string;
  name: string;
  type: "llm" | string;
  /** Can this provider run model calls? Separate from billing access. */
  status: ProviderStatus;
  /** Exact env var to set when status === "not_configured". */
  missing_env_var?: string | null;
  balance?: number | null;
  budget?: number | null;
  currency?: string;
  /** Whether backend has admin access to the provider's billing API. */
  balance_source?: BalanceSource;
  balance_error?: string | null;
  /** Where the "spent" figure came from. */
  spent_source?: SpentSource;
  last_updated?: string | null;
  organization?: {
    id?: string;
    name?: string;
    created_at?: string;
  } | null;
  rate_limits?: unknown[];
  models?: string[];
  calls_today?: number;
  errors_today?: number;
}

export interface TrackerEntry {
  id: string;
  name?: string;
  status: ProviderStatus;
  calls_today?: number;
  errors_today?: number;
  last_call?: string | null;
  last_error?: string | null;
}

export interface IntegrationsResponse {
  providers: ProviderEntry[];
  trackers: TrackerEntry[];
}
