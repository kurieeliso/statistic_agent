import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  DollarSign,
  GitMerge,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ChartCard, EmptyChart } from "@/components/dashboard/ChartCard";
import { useStats } from "@/hooks/useStats";
import { useTasks } from "@/hooks/useTasks";
import { useConnection } from "@/store/connection";
import { cn, formatMoney, formatNumber, formatPercent } from "@/lib/utils";
import { totalTaskTokens } from "@/types/task";
import type { TaskRecord, TaskStatus } from "@/types/task";

const FILTERS: Array<{ key: TaskStatus | "all"; label: string }> = [
  { key: "all", label: "All" },
  { key: "processing", label: "Processing" },
  { key: "queued", label: "Queued" },
  { key: "completed", label: "Completed" },
  { key: "failed", label: "Failed" },
  { key: "cancelled", label: "Cancelled" },
];

const PAGE_SIZE = 50;

function pickStr(...values: unknown[]): string {
  for (const v of values) {
    if (typeof v === "string" && v.trim().length > 0) return v;
  }
  return "";
}

function pickNum(...values: unknown[]): number {
  for (const v of values) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return 0;
}

export function LogsPage() {
  const [status, setStatus] = useState<TaskStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const wsHealthy = useConnection((s) => s.status === "connected");
  const navigate = useNavigate();

  // The global tasks WS feed is mounted in <AppShell />, so cache updates
  // and audio cues are already wired up — nothing to do here.

  const tasksQuery = useTasks({
    status,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });
  const { data: stats } = useStats({}, !wsHealthy);

  const allTasks = tasksQuery.data?.tasks ?? [];
  const total = tasksQuery.data?.total ?? allTasks.length;

  const filtered = useMemo(() => {
    if (!search.trim()) return allTasks;
    const q = search.toLowerCase();
    return allTasks.filter((t) => {
      const fields = [
        t.title,
        t.description,
        t.id,
        t.task_id,
        t.project_id,
        t.user_id,
        t.stage,
        t.type,
        t.model,
        t.provider,
      ];
      return fields.some(
        (f) => typeof f === "string" && f.toLowerCase().includes(q),
      );
    });
  }, [allTasks, search]);

  const tasksBlock = stats?.tasks;
  const financial = stats?.financial;

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Logs"
        subtitle="Live feed of agent task activity"
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => tasksQuery.refetch()}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Current balance"
          value={formatMoney(financial?.balance)}
          hint={`spent ${formatMoney(financial?.spent)}`}
          icon={Wallet}
          tone="success"
        />
        <StatCard
          label="Active tasks"
          value={formatNumber(
            (tasksBlock?.processing ?? 0) + (tasksBlock?.queued ?? 0),
          )}
          hint={`${formatNumber(tasksBlock?.processing)} running · ${formatNumber(
            tasksBlock?.queued,
          )} queued`}
          icon={Loader2}
        />
        <StatCard
          label="Completed"
          value={formatNumber(tasksBlock?.completed)}
          hint={`${formatPercent(
            tasksBlock?.total
              ? (tasksBlock?.completed ?? 0) / tasksBlock.total
              : 0,
          )} of total`}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Failed"
          value={formatNumber(tasksBlock?.failed)}
          icon={AlertTriangle}
          tone="destructive"
        />
      </section>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="flex flex-1 items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search loaded page by id, title, project, user, stage, model..."
              className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => {
                  setStatus(f.key);
                  setPage(0);
                }}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  status === f.key
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted text-muted-foreground hover:bg-muted/70",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <ChartCard
        title="Task feed"
        description={`${filtered.length} of ${formatNumber(total)} task${total === 1 ? "" : "s"}`}
        action={
          <Badge variant="secondary" className="gap-1.5">
            <Layers className="h-3 w-3" />
            {tasksQuery.isFetching ? "refreshing…" : "live via WebSocket"}
          </Badge>
        }
      >
        {tasksQuery.isError ? (
          <EndpointError
            message={tasksQuery.error instanceof Error ? tasksQuery.error.message : "Failed to load tasks"}
            onRetry={() => tasksQuery.refetch()}
          />
        ) : tasksQuery.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-md" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyChart message="No tasks match the current filters" />
        ) : (
          <>
            <div className="rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead className="text-right">Tokens</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((t) => (
                    <TaskRow
                      key={t.id}
                      task={t}
                      onClick={() => navigate(`/tasks/${encodeURIComponent(t.id)}`)}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Page {page + 1} of {pageCount}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0 || tasksQuery.isFetching}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPage((p) => Math.min(pageCount - 1, p + 1))
                  }
                  disabled={page >= pageCount - 1 || tasksQuery.isFetching}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </ChartCard>
    </div>
  );
}

function TaskRow({
  task,
  onClick,
}: {
  task: TaskRecord;
  onClick: () => void;
}) {
  const id = task.id;
  const title = pickStr(task.title) || id || "Untitled";
  const updated = pickStr(
    task.updated_at,
    task.completed_at,
    task.started_at,
    task.created_at,
  );
  const stage = pickStr(task.stage as string, task.type);
  const project = pickStr(task.project_id ?? "");
  const tokens = totalTaskTokens(task);
  const cost = pickNum(task.cost);
  const model = pickStr(task.model ?? "", task.provider ?? "");

  return (
    <TableRow
      className="cursor-pointer"
      onClick={onClick}
      role="link"
      tabIndex={0}
    >
      <TableCell className="font-medium">
        <div className="flex items-center gap-1.5">
          <span className="truncate">{title}</span>
          <MrLink url={task.result?.gitlab_mr_url} />
        </div>
        <div className="font-mono text-[11px] text-muted-foreground">{id}</div>
        {typeof task.error === "string" && task.error ? (
          <div className="mt-1 line-clamp-1 text-[11px] text-destructive">
            {task.error}
          </div>
        ) : null}
      </TableCell>
      <TableCell>
        <StatusBadge status={task.status} />
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">
        {stage ? <Badge variant="outline">{stage}</Badge> : "—"}
      </TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground">
        {project || "—"}
      </TableCell>
      <TableCell className="font-mono text-[11px] text-muted-foreground">
        {model || "—"}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Coins className="h-3 w-3 text-muted-foreground" />
          {formatNumber(tokens)}
        </span>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <span className="inline-flex items-center gap-1">
          <DollarSign className="h-3 w-3 text-muted-foreground" />
          {formatMoney(cost).replace("$", "")}
        </span>
      </TableCell>
      <TableCell className="text-right text-xs text-muted-foreground">
        {formatRelative(updated)}
      </TableCell>
    </TableRow>
  );
}

/**
 * Tiny "Open MR" pill rendered next to the task title in lists when the
 * agent has produced a merge request. Stops the row's onClick propagation
 * so tapping it opens the MR in a new tab instead of navigating to the
 * task detail page.
 */
function MrLink({ url }: { url?: string | null }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      title="Open the merge request created for this task"
      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-success/30 bg-success/10 px-1.5 py-0.5 text-[10.5px] font-semibold text-success transition-colors hover:bg-success/15"
    >
      <GitMerge className="h-3 w-3" />
      MR
    </a>
  );
}

function EndpointError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div className="max-w-md text-sm text-muted-foreground">{message}</div>
      <Button size="sm" onClick={onRetry}>
        <RefreshCw className="h-4 w-4" />
        Try again
      </Button>
    </div>
  );
}

function formatRelative(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const seconds = Math.round((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h ago`;
  return d.toLocaleDateString();
}
