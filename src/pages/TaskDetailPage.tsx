import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Boxes,
  ChevronRight,
  CircleDashed,
  Clock,
  Coins,
  DollarSign,
  ExternalLink,
  FileCode2,
  GitBranch,
  Hash,
  Loader2,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCw,
  ServerCrash,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LogTerminal } from "@/components/dashboard/LogTerminal";
import { useTask } from "@/hooks/useTasks";
import { useTaskLogsSocket } from "@/hooks/useTaskLogsSocket";
import { cancelTask, retryTask } from "@/api/tasks";
import { cn, formatMoney, formatNumber } from "@/lib/utils";
import { totalTaskTokens } from "@/types/task";
import type { TaskIteration, TaskRecord } from "@/types/task";

export function TaskDetailPage() {
  const { taskId = "" } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: task, isLoading, isError, error, refetch } = useTask(taskId);

  const logsState = useTaskLogsSocket({
    taskId: taskId || null,
    enabled: Boolean(taskId),
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelTask(taskId),
    onSuccess: (updated) => {
      qc.setQueryData<TaskRecord>(["task", taskId], (existing) => ({
        ...(existing ?? {}),
        ...updated,
      }));
    },
  });

  const retryMutation = useMutation({
    mutationFn: () => retryTask(taskId),
    onSuccess: (res) => {
      navigate(`/tasks/${encodeURIComponent(res.id)}`);
    },
  });

  const canCancel =
    !!task && (task.status === "processing" || task.status === "queued");
  const canRetry =
    !!task &&
    (task.status === "failed" ||
      task.status === "cancelled" ||
      task.status === "completed");

  if (isError) {
    return (
      <div className="space-y-6">
        <BackLink onClick={() => navigate("/logs")} />
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
              <ServerCrash className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold">Task not found</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "Couldn't load task details."}
            </p>
            <Button onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              Try again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <BackLink onClick={() => navigate("/logs")} />

      {/* ============= HERO ============= */}
      <Card>
        <div className="space-y-4 p-6">
          {/* Title row */}
          <div className="flex flex-wrap items-start gap-4">
            <div className="min-w-0 flex-1 space-y-2">
              {isLoading || !task ? (
                <>
                  <Skeleton className="h-7 w-2/3" />
                  <Skeleton className="h-4 w-1/3" />
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate text-[22px] font-semibold tracking-tight leading-tight text-foreground">
                      {pickStr(task.title) || taskId}
                    </h1>
                    <StatusBadge status={task.status} />
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                    <Hash className="h-3 w-3" />
                    <span className="truncate">{taskId}</span>
                  </div>
                </>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {task?.result?.gitlab_mr_url ? (
                <Button
                  asChild
                  size="sm"
                  variant="success"
                  className="shadow-sm"
                >
                  <a
                    href={String(task.result.gitlab_mr_url)}
                    target="_blank"
                    rel="noreferrer"
                    title="Open the merge request created for this task"
                  >
                    <GitBranch className="h-4 w-4" />
                    Open MR
                    <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                  </a>
                </Button>
              ) : null}
              {canCancel ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => cancelMutation.mutate()}
                  disabled={cancelMutation.isPending}
                >
                  <PauseCircle className="h-4 w-4" />
                  {cancelMutation.isPending ? "Cancelling…" : "Cancel"}
                </Button>
              ) : null}
              {canRetry ? (
                <Button
                  size="sm"
                  onClick={() => retryMutation.mutate()}
                  disabled={retryMutation.isPending}
                >
                  <RotateCw className="h-4 w-4" />
                  {retryMutation.isPending ? "Retrying…" : "Retry"}
                </Button>
              ) : null}
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>

          {/* Meta chips */}
          {task && <MetaChips task={task} />}

          {/* Description */}
          {task?.description ? (
            <div className="rounded-lg border-l-2 border-primary/40 bg-muted/40 px-4 py-3 text-sm leading-relaxed text-foreground/90">
              {task.description}
            </div>
          ) : null}

          {/* Error */}
          {task?.error ? (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="break-words">{task.error}</span>
            </div>
          ) : null}
        </div>

        {/* KPI strip */}
        {task ? <KpiStrip task={task} /> : null}
      </Card>

      {/* Limited record hint */}
      {task ? <LimitedRecordHint task={task} /> : null}

      {/* ============= RESULT ============= */}
      {task?.result && hasResultLinks(task.result) ? (
        <Card>
          <CardContent className="p-6">
            <SectionTitle icon={<FileCode2 className="h-3.5 w-3.5" />}>
              Output
            </SectionTitle>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {task.result.gitlab_mr_url ? (
                <ResultLink
                  href={task.result.gitlab_mr_url}
                  icon={<GitBranch className="h-3.5 w-3.5" />}
                >
                  GitLab MR
                </ResultLink>
              ) : null}
              {task.result.comment_url ? (
                <ResultLink href={task.result.comment_url}>Comment</ResultLink>
              ) : null}
              {task.result.card_url ? (
                <ResultLink href={task.result.card_url}>Card</ResultLink>
              ) : null}
              {typeof task.result.files_changed === "number" ? (
                <Badge variant="secondary">
                  {task.result.files_changed} files changed
                </Badge>
              ) : null}
            </div>
            {task.result.summary ? (
              <p className="mt-3 text-sm leading-relaxed text-foreground/90">
                {task.result.summary}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* ============= ITERATIONS ============= */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <SectionTitle icon={<Sparkles className="h-3.5 w-3.5" />}>
              Iterations
            </SectionTitle>
            <Badge variant="secondary">
              {(task?.iterations ?? []).length} steps
            </Badge>
          </div>
          {isLoading ? (
            <Skeleton className="mt-4 h-32 w-full" />
          ) : (task?.iterations ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              {task?.status === "processing" || task?.status === "queued"
                ? "No iteration details yet — they appear once the agent finishes a step."
                : "Backend didn't record per-iteration details for this task. Live log below is still the full record."}
            </p>
          ) : (
            <ol className="mt-4 space-y-2">
              {(task?.iterations ?? []).map((it) => (
                <IterationRow key={it.n} iter={it} />
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      {/* ============= LIVE LOGS ============= */}
      <LogsSection logsState={logsState} taskStatus={task?.status} />
    </div>
  );
}

/* ====================================================================== */
/*  Hero pieces                                                            */
/* ====================================================================== */

function MetaChips({ task }: { task: TaskRecord }) {
  const chips: React.ReactNode[] = [];

  if (task.stage) {
    chips.push(
      <Chip key="stage" icon={<Sparkles className="h-3 w-3" />}>
        {String(task.stage)}
      </Chip>,
    );
  }
  if (task.iteration) {
    chips.push(
      <Chip key="iter">
        iter {task.iteration}
        {typeof task.max_iterations === "number" && task.max_iterations > 0
          ? ` / ${task.max_iterations}`
          : ""}
      </Chip>,
    );
  }
  if (task.type) {
    chips.push(
      <Chip key="type">
        <span className="capitalize">{String(task.type)}</span>
      </Chip>,
    );
  }
  if (task.project_id) {
    chips.push(
      <Chip key="project" icon={<Boxes className="h-3 w-3" />}>
        {task.project_id}
      </Chip>,
    );
  }
  if (task.model) {
    chips.push(
      <Chip key="model">
        <span className="font-mono text-[10.5px]">{task.model}</span>
      </Chip>,
    );
  }
  if (task.user_id) {
    chips.push(
      <Chip key="user" icon={<CircleDashed className="h-3 w-3" />}>
        {task.user_id}
      </Chip>,
    );
  }
  if (task.source) {
    chips.push(<SourceChip key="source" task={task} />);
  }

  if (chips.length === 0) return null;

  return <div className="flex flex-wrap items-center gap-1.5">{chips}</div>;
}

function Chip({
  icon,
  children,
}: {
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] font-medium text-foreground/80">
      {icon}
      {children}
    </span>
  );
}

function SourceChip({ task }: { task: TaskRecord }) {
  const s = task.source;
  if (!s) return null;
  const inner = (
    <>
      <span className="capitalize">{s.type}</span>
      {s.external_id ? (
        <span className="font-mono text-[10.5px] text-muted-foreground">
          {s.external_id}
        </span>
      ) : null}
    </>
  );
  if (s.url) {
    return (
      <a
        href={s.url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:text-foreground"
      >
        {inner}
        <ExternalLink className="h-3 w-3 opacity-60" />
      </a>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] font-medium text-foreground/80">
      {inner}
    </span>
  );
}

function KpiStrip({ task }: { task: TaskRecord }) {
  const tokens = totalTaskTokens(task);
  const duration =
    typeof task.duration_ms === "number" && task.duration_ms > 0
      ? task.duration_ms
      : task.started_at && task.completed_at
        ? Math.max(
            0,
            new Date(task.completed_at).getTime() -
              new Date(task.started_at).getTime(),
          )
        : 0;
  const iterations = task.iterations?.length ?? 0;

  return (
    <div className="grid grid-cols-2 divide-y divide-border border-t border-border md:grid-cols-4 md:divide-x md:divide-y-0">
      <Kpi
        label="Tokens"
        value={formatNumber(tokens)}
        sub={formatTokenBreakdown(task)}
      />
      <Kpi
        label="Cost"
        value={formatMoney(task.cost)}
        tone="warning"
      />
      <Kpi
        label="Iterations"
        value={iterations > 0 ? formatNumber(iterations) : "—"}
        sub={
          typeof task.max_iterations === "number" && task.max_iterations > 0
            ? `cap ${task.max_iterations}`
            : undefined
        }
      />
      <Kpi
        label="Duration"
        value={duration > 0 ? formatDuration(duration) : "—"}
        sub={
          task.started_at
            ? `started ${formatDateTime(task.started_at)}`
            : undefined
        }
      />
    </div>
  );
}

function Kpi({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "warning" | "success";
}) {
  return (
    <div className="px-6 py-4">
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </div>
      <div
        className={cn(
          "mt-0.5 text-[22px] font-semibold tabular-nums",
          tone === "warning"
            ? "text-warning"
            : tone === "success"
              ? "text-success"
              : "text-foreground",
        )}
      >
        {value}
      </div>
      {sub ? (
        <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
          {sub}
        </div>
      ) : null}
    </div>
  );
}

function SectionTitle({
  icon,
  children,
}: {
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
      {icon}
      {children}
    </div>
  );
}

/* ====================================================================== */
/*  Iterations                                                             */
/* ====================================================================== */

function IterationRow({ iter }: { iter: TaskIteration }) {
  const tokens = useMemo(() => {
    const t = iter.tokens;
    if (!t) return 0;
    return (t.input ?? 0) + (t.output ?? 0) + (t.create ?? 0) + (t.read ?? 0);
  }, [iter.tokens]);
  const [expanded, setExpanded] = useState(false);
  const hasCalls = !!iter.tool_calls && iter.tool_calls.length > 0;

  return (
    <li className="rounded-lg border border-border bg-background transition-colors hover:border-primary/30">
      <button
        type="button"
        disabled={!hasCalls}
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left disabled:cursor-default"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[12px] font-bold text-primary tabular-nums">
          {iter.n}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            {iter.stage || "step"}
            {typeof iter.duration_ms === "number" ? (
              <span className="text-[11px] font-normal text-muted-foreground">
                · {(iter.duration_ms / 1000).toFixed(1)}s
              </span>
            ) : null}
          </div>
          {hasCalls ? (
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              {iter.tool_calls!.length} tool call
              {iter.tool_calls!.length === 1 ? "" : "s"}
            </div>
          ) : null}
        </div>
        <div className="hidden items-center gap-3 text-[11px] text-muted-foreground sm:inline-flex">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Coins className="h-3 w-3" />
            {formatNumber(tokens)}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <DollarSign className="h-3 w-3" />
            {formatMoney(iter.cost).replace("$", "")}
          </span>
        </div>
        {hasCalls ? (
          <ChevronRight
            className={cn(
              "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
              expanded && "rotate-90",
            )}
          />
        ) : (
          <span className="h-4 w-4 shrink-0" />
        )}
      </button>
      {hasCalls && expanded ? (
        <div className="border-t border-border bg-muted/30 p-2 space-y-1">
          {iter.tool_calls!.map((tc, i) => (
            <div
              key={i}
              className="flex items-center gap-2 rounded-md bg-background/60 px-2 py-1.5 text-xs"
            >
              <span className="font-mono text-foreground">{tc.tool}</span>
              {tc.args ? (
                <span className="truncate font-mono text-[10.5px] text-muted-foreground">
                  {JSON.stringify(tc.args)}
                </span>
              ) : null}
              <span
                className={cn(
                  "ml-auto rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                  tc.ok === false
                    ? "bg-destructive/15 text-destructive"
                    : "bg-success/15 text-success",
                )}
              >
                {tc.ok === false ? "fail" : "ok"}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </li>
  );
}

/* ====================================================================== */
/*  Logs                                                                   */
/* ====================================================================== */

function LogsSection({
  logsState,
  taskStatus,
}: {
  logsState: ReturnType<typeof useTaskLogsSocket>;
  taskStatus?: TaskRecord["status"];
}) {
  const [stuckMs, setStuckMs] = useState(0);
  const isStuck =
    (logsState.status === "reconnecting" ||
      logsState.status === "connected") &&
    logsState.entries.length === 0;

  useEffect(() => {
    if (!isStuck) {
      setStuckMs(0);
      return;
    }
    const start = Date.now();
    const t = setInterval(() => setStuckMs(Date.now() - start), 1000);
    return () => clearInterval(t);
  }, [isStuck]);

  const showStuckHint = isStuck && stuckMs > 6000;
  const taskIsFinal =
    taskStatus === "completed" ||
    taskStatus === "failed" ||
    taskStatus === "cancelled";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <SectionTitle icon={<PlayCircle className="h-3.5 w-3.5" />}>
          Live logs
        </SectionTitle>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {logsState.status === "connected" ? (
            <span className="inline-flex items-center gap-1.5 text-success">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-success animate-pulse-dot" />
              streaming
            </span>
          ) : logsState.status === "connecting" ? (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin" />
              connecting…
            </span>
          ) : logsState.status === "reconnecting" ? (
            <span className="inline-flex items-center gap-1.5 text-warning">
              reconnecting…
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <XCircle className="h-3 w-3" />
              disconnected
            </span>
          )}
        </div>
      </div>
      {logsState.error ? (
        <Card>
          <CardContent className="py-6 text-center text-sm text-muted-foreground">
            {logsState.error === "task_not_found"
              ? "No log stream — task not found on the server."
              : logsState.error}
          </CardContent>
        </Card>
      ) : (
        <>
          {showStuckHint ? (
            <div className="rounded-lg border border-warning/40 bg-warning/5 px-4 py-3 text-xs">
              <div className="font-semibold text-warning">
                No log stream from backend
              </div>
              <div className="mt-1 text-muted-foreground">
                Connected to{" "}
                <code className="font-mono">/ws/tasks/&lt;id&gt;/logs</code>{" "}
                for {Math.round(stuckMs / 1000)}s with zero entries received
                {logsState.status === "reconnecting"
                  ? " (cycle keeps reconnecting)"
                  : " (socket open, silent)"}
                .{" "}
                {taskIsFinal ? (
                  <>
                    The task is{" "}
                    <span className="font-mono">{taskStatus}</span> — its log
                    history likely wasn't captured to Redis Stream when it
                    ran, so the backfill cursor finds nothing.
                  </>
                ) : (
                  <>
                    Either the task hasn't started emitting logs yet, or
                    backend's{" "}
                    <code className="font-mono">/ws/tasks/:id/logs</code>{" "}
                    isn't returning data for this task_id.
                  </>
                )}
              </div>
            </div>
          ) : null}
          <LogTerminal
            entries={logsState.entries}
            emptyMessage={
              taskIsFinal
                ? "Backend has no log stream for this completed task."
                : "Waiting for the agent to emit log entries…"
            }
          />
        </>
      )}
    </div>
  );
}

/* ====================================================================== */
/*  Other bits                                                             */
/* ====================================================================== */

function LimitedRecordHint({ task }: { task: TaskRecord }) {
  const noModel = !task.model || task.model === "unknown";
  const noTokens = totalTaskTokens(task) === 0;
  const noCost = !task.cost || task.cost === 0;
  const noIterations = !(task.iterations && task.iterations.length > 0);
  const isFinal =
    task.status === "completed" ||
    task.status === "failed" ||
    task.status === "cancelled";

  if (!isFinal) return null;
  if (!(noModel && noTokens && noCost && noIterations)) return null;

  return (
    <div className="rounded-lg border border-warning/40 bg-warning/5 px-4 py-3 text-xs">
      <div className="font-semibold text-warning">Limited task record</div>
      <div className="mt-1 text-muted-foreground">
        Backend has only the basic fields for this task (status, project,
        source). The model used, token usage, cost, iterations and log stream
        are all missing — most likely this task ran before per-task
        instrumentation was enabled, or it crashed before metrics were
        persisted. New tasks should show the full breakdown.
      </div>
    </div>
  );
}

function ResultLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground/85 transition-colors hover:border-primary/40 hover:text-primary"
    >
      {icon}
      {children}
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} className="-ml-2">
      <ArrowLeft className="h-4 w-4" />
      Back to logs
    </Button>
  );
}

function hasResultLinks(r: TaskRecord["result"]): boolean {
  if (!r) return false;
  return Boolean(
    r.gitlab_mr_url || r.comment_url || r.card_url || r.summary || r.files_changed,
  );
}

function pickStr(...values: unknown[]): string {
  for (const v of values) {
    if (typeof v === "string" && v.trim().length > 0) return v;
  }
  return "";
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const m = Math.floor(ms / 60_000);
  const s = Math.round((ms % 60_000) / 1000);
  return `${m}m ${s}s`;
}

function formatTokenBreakdown(task: TaskRecord): string | undefined {
  const t = task.tokens;
  if (!t || typeof t === "number") return undefined;
  const parts: string[] = [];
  if (typeof t.input === "number") parts.push(`in ${formatNumber(t.input)}`);
  if (typeof t.output === "number") parts.push(`out ${formatNumber(t.output)}`);
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

// Keep handy `Clock` import in the symbol table for downstream callers.
void Clock;
