import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CircleDollarSign,
  Coins,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FiltersBar } from "@/components/dashboard/FiltersBar";
import { BalanceCard } from "@/components/dashboard/BalanceCard";
import { StatCard } from "@/components/dashboard/StatCard";
import { TaskStatusChart } from "@/components/dashboard/TaskStatusChart";
import { TokenUsageChart } from "@/components/dashboard/TokenUsageChart";
import { ProjectStatsChart } from "@/components/dashboard/ProjectStatsChart";
import { TimelineChart } from "@/components/dashboard/TimelineChart";
import { FinancialChart } from "@/components/dashboard/FinancialChart";
import { UserActivityTable } from "@/components/dashboard/UserActivityTable";
import { useStats } from "@/hooks/useStats";
import { formatMoney, formatNumber, formatPercent } from "@/lib/utils";
import { PageHeader } from "@/components/layout/PageHeader";
import { useConnection } from "@/store/connection";
import type { StatsFilters } from "@/types/stats";

export function DashboardPage() {
  const [filters, setFilters] = useState<StatsFilters>({});
  const wsHealthy = useConnection((s) => s.status === "connected");

  const { data, isLoading, isError, error, refetch } = useStats(
    filters,
    !wsHealthy,
  );

  const tasks = data?.tasks;
  const tokens = data?.tokens;
  const financial = data?.financial;

  const totalTokens = useMemo(() => {
    if (!tokens) return 0;
    return (
      (tokens.input ?? 0) +
      (tokens.output ?? 0) +
      (tokens.cache_creation ?? 0) +
      (tokens.cache_read ?? 0)
    );
  }, [tokens]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle="Overview of agent activity, tokens and spend"
      />

      <FiltersBar value={filters} onChange={setFilters} />

      {isError ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">
                Couldn't load statistics
              </h2>
              <p className="text-sm text-muted-foreground">
                {error instanceof Error
                  ? error.message
                  : "Something went wrong."}
              </p>
            </div>
            <Button onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <BalanceCard filters={filters} />

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            <StatCard
              label="Total tasks"
              value={formatNumber(tasks?.total)}
              hint={`avg ${formatNumber(tasks?.avg_iterations)} iterations`}
              icon={Activity}
              loading={isLoading}
            />
            <StatCard
              label="Completed"
              value={formatNumber(tasks?.completed)}
              hint={`${formatPercent(
                tasks?.total ? (tasks?.completed ?? 0) / tasks.total : 0,
              )} success rate`}
              icon={CheckCircle2}
              tone="success"
              loading={isLoading}
            />
            <StatCard
              label="Failed"
              value={formatNumber(tasks?.failed)}
              hint={`${formatNumber(tasks?.queued)} queued · ${formatNumber(
                tasks?.processing,
              )} processing`}
              icon={AlertTriangle}
              tone="destructive"
              loading={isLoading}
            />
            <StatCard
              label="Total tokens"
              value={formatNumber(totalTokens)}
              hint={`in ${formatNumber(tokens?.input)} · out ${formatNumber(
                tokens?.output,
              )}`}
              icon={Coins}
              loading={isLoading}
            />
            <StatCard
              label="Money spent"
              value={formatMoney(financial?.spent)}
              hint="this period"
              icon={CircleDollarSign}
              tone="warning"
              loading={isLoading}
            />
            <StatCard
              label="Cache hit ratio"
              value={formatPercent(tokens?.cache_hit_ratio)}
              hint={`${formatNumber(tokens?.cache_read)} cached reads`}
              icon={Wallet}
              tone="success"
              loading={isLoading}
            />
          </section>

          <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <TaskStatusChart tasks={tasks} />
            <TokenUsageChart tokens={tokens} />
            <FinancialChart financial={financial} />
          </section>

          <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <TimelineChart timeline={data?.timeline} />
            <ProjectStatsChart tasks={tasks} />
          </section>

          <section className="grid grid-cols-1 gap-4">
            <UserActivityTable users={data?.users} />
          </section>
        </>
      )}
    </div>
  );
}
