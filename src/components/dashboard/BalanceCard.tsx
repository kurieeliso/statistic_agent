import { AlertTriangle, DollarSign, Info, Plug, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ManualBalanceEditor } from "@/components/dashboard/ManualBalanceEditor";
import { useStats } from "@/hooks/useStats";
import { useConnection } from "@/store/connection";
import { useManualBalance } from "@/store/manualBalance";
import { cn, formatMoney, formatPercent } from "@/lib/utils";
import type { ProviderBalance, StatsFilters } from "@/types/stats";

interface Props {
  threshold?: number;
  filters?: StatsFilters;
}

export function BalanceCard({ threshold = 10, filters }: Props) {
  const wsHealthy = useConnection((s) => s.status === "connected");
  const { data, isLoading } = useStats(filters ?? {}, !wsHealthy);
  const manualBalance = useManualBalance((s) => s.value);

  const fin = data?.financial;
  const providers = Object.entries(fin?.balances_by_provider ?? {});

  const configuredProviders = providers.filter(
    ([, p]) => p.source && p.source !== "not_configured",
  );
  const hasBudget = configuredProviders.some(
    (entry) => typeof entry[1].budget === "number" && (entry[1].budget ?? 0) > 0,
  );
  const noBudgetProviders = configuredProviders.filter(
    (entry) => entry[1].source === "live-no-budget",
  );

  const backendBalance =
    typeof fin?.balance === "number" && fin.balance !== null ? fin.balance : null;
  // Manual override wins when set — that's the escape hatch for backends
  // that can't pull live credit.
  const balance = manualBalance != null ? manualBalance : backendBalance;
  const spent = typeof fin?.spent === "number" ? fin.spent : 0;
  const budget =
    typeof fin?.budget === "number" && fin.budget > 0 ? fin.budget : 0;

  const balanceKnown = balance != null;
  const isManual = manualBalance != null;
  const used = budget > 0 && balance != null ? Math.min(1, spent / budget) : 0;
  const low = balance != null && balance > 0 && balance < threshold;

  const periodLabel = describePeriod(filters);

  return (
    <Card className={cn(low && "border-destructive/40")}>
      <CardContent className="p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-xl",
                low
                  ? "bg-destructive/12 text-destructive"
                  : "bg-primary-soft text-primary",
              )}
            >
              {low ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <Wallet className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Current balance
                {low ? <Badge variant="destructive">Low balance</Badge> : null}
                {isManual ? (
                  <Badge
                    variant="secondary"
                    title="Override set manually on the frontend"
                  >
                    manual
                  </Badge>
                ) : null}
              </div>
              {isLoading && !isManual ? (
                <Skeleton className="mt-1 h-9 w-40" />
              ) : balanceKnown && (balance ?? 0) > 0 ? (
                <div
                  className={cn(
                    "text-[36px] leading-none font-semibold tabular-nums tracking-tight",
                    low ? "text-destructive" : "text-foreground",
                  )}
                >
                  {formatMoney(balance ?? 0)}
                </div>
              ) : (
                <div className="text-3xl font-semibold tabular-nums text-muted-foreground">
                  —
                </div>
              )}
              <div className="mt-1 text-xs text-muted-foreground">
                {budget > 0
                  ? `of ${formatMoney(budget)} total budget`
                  : "Budget not set"}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 lg:w-[320px]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Spent {periodLabel}</span>
              <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                <DollarSign className="h-3 w-3 text-muted-foreground" />
                {formatMoney(spent).replace("$", "")}
              </span>
            </div>
            {budget > 0 ? (
              <>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      used > 0.85 ? "bg-destructive" : "bg-primary",
                    )}
                    style={{ width: `${Math.round(used * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{formatPercent(used)} used</span>
                  <span>{formatPercent(1 - used)} remaining</span>
                </div>
              </>
            ) : null}
          </div>
        </div>

        {!hasBudget && configuredProviders.length > 0 ? (
          <NoBudgetHint providers={noBudgetProviders.map(([id]) => id)} />
        ) : null}

        {/* Manual balance escape hatch — when backend can't pull live credit,
            the user can input a value here and the rest of the UI uses it. */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="text-[11px] text-muted-foreground">
            {isManual
              ? "Manual override is active — the backend balance is being ignored."
              : "Backend can't fetch live credit? Set a value manually for display."}
          </div>
          <ManualBalanceEditor />
        </div>

        {providers.length > 0 ? (
          <div className="mt-6 border-t border-border pt-4">
            <div className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              By provider
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {providers.map(([id, p]) => (
                <ProviderTile key={id} id={id} provider={p} />
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function describePeriod(filters?: StatsFilters): string {
  if (!filters?.start_date && !filters?.end_date) return "this period";
  if (filters.start_date && filters.end_date) {
    if (filters.start_date === filters.end_date) return `on ${filters.start_date}`;
    return `${filters.start_date} → ${filters.end_date}`;
  }
  if (filters.start_date) return `since ${filters.start_date}`;
  if (filters.end_date) return `until ${filters.end_date}`;
  return "this period";
}

function NoBudgetHint({ providers }: { providers: string[] }) {
  if (providers.length === 0) return null;
  const primary = providers[0];
  const envVar = `${primary.toUpperCase()}_BUDGET`;
  return (
    <div className="mt-5 flex flex-col gap-1 rounded-lg border border-info/40 bg-info/5 px-4 py-3 text-xs text-foreground">
      <div className="flex items-center gap-1.5 font-semibold text-info">
        <Info className="h-3.5 w-3.5" />
        Balance unavailable — budget not set on backend
      </div>
      <div className="text-muted-foreground">
        Anthropic Admin API doesn't expose remaining credit, so backend computes{" "}
        <code className="font-mono text-foreground">balance = budget − spent</code>.
        Set <code className="font-mono text-foreground">{envVar}</code> on the
        agent's environment and restart the API.
      </div>
    </div>
  );
}

function ProviderTile({
  id,
  provider,
}: {
  id: string;
  provider: ProviderBalance;
}) {
  const isConfigured = provider.source !== "not_configured";
  const hasBalance =
    typeof provider.balance === "number" && provider.balance !== null;
  const stale = provider.spent_source === "local-fallback";

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg border border-border bg-background p-3 transition-colors hover:bg-muted/50",
        !isConfigured && "opacity-60",
      )}
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
        <Plug className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium capitalize">{id}</span>
          {provider.source === "not_configured" ? (
            <Badge variant="secondary" className="text-[10px]">
              off
            </Badge>
          ) : provider.source === "live-no-budget" ? (
            <Badge variant="warning" className="text-[10px]">
              no budget
            </Badge>
          ) : provider.source === "error" ? (
            <Badge variant="destructive" className="text-[10px]">
              error
            </Badge>
          ) : null}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span>spent {formatMoney(provider.spent)}</span>
          {stale ? (
            <span
              title="Admin API was unreachable — spend computed from local counter"
              className="rounded bg-warning/15 px-1 py-px text-[9px] uppercase tracking-wide text-warning"
            >
              local
            </span>
          ) : null}
        </div>
      </div>
      <div className="text-right">
        <div className="text-sm font-semibold tabular-nums">
          {hasBalance ? formatMoney(provider.balance ?? 0) : "—"}
        </div>
        {typeof provider.budget === "number" && provider.budget > 0 ? (
          <div className="text-[10px] text-muted-foreground">
            of {formatMoney(provider.budget)}
          </div>
        ) : null}
      </div>
    </div>
  );
}
