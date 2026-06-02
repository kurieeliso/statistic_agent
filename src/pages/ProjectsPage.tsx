import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  GitBranch,
  GitMerge,
  Inbox,
  RefreshCw,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { ChartCard, EmptyChart } from "@/components/dashboard/ChartCard";
import { TaskStatusChart } from "@/components/dashboard/TaskStatusChart";
import { TimelineChart } from "@/components/dashboard/TimelineChart";
import { useProject, useProjects } from "@/hooks/useProjects";
import { useStats } from "@/hooks/useStats";
import { useTasks } from "@/hooks/useTasks";
import {
  buildTimelineFromTasks,
  cn,
  formatMoney,
  formatNumber,
  formatPercent,
  toNumberEntries,
} from "@/lib/utils";
import type { Project } from "@/types/project";

type StatusFilter = "all" | "active" | "paused" | "archived";
type SortKey = "activity" | "tasks" | "success" | "name";

const STATUS_FILTERS: Array<{ key: StatusFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
  { key: "archived", label: "Archived" },
];

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: "activity", label: "Last activity" },
  { key: "tasks", label: "Most tasks" },
  { key: "success", label: "Best success rate" },
  { key: "name", label: "Name (A→Z)" },
];

/** Stable color picker for the project avatar tile based on the name. */
const AVATAR_PALETTE = [
  "bg-blue-500/15 text-blue-600 dark:text-blue-300",
  "bg-violet-500/15 text-violet-600 dark:text-violet-300",
  "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  "bg-amber-500/15 text-amber-600 dark:text-amber-300",
  "bg-rose-500/15 text-rose-600 dark:text-rose-300",
  "bg-cyan-500/15 text-cyan-600 dark:text-cyan-300",
  "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300",
] as const;

function avatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  const idx = Math.abs(hash) % AVATAR_PALETTE.length;
  return AVATAR_PALETTE[idx];
}

function projectInitials(name: string): string {
  return (
    name
      .replace(/[_\-]/g, " ")
      .split(/\s+/)
      .map((s) => s[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "PR"
  );
}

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

export function ProjectsPage() {
  const { projectId } = useParams();
  if (projectId) return <ProjectDetail projectId={projectId} />;
  return <ProjectList />;
}

function ProjectList() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("activity");
  const { data: projects, isLoading, isError, refetch } = useProjects();

  // Fallback derivation from /api/stats when /api/projects is unavailable.
  const { data: statsData } = useStats({}, true);
  const fallbackProjects: Project[] = useMemo(() => {
    if (projects && projects.length > 0) return [];
    const entries = toNumberEntries(statsData?.tasks?.by_project);
    return entries.map((e) => ({
      id: e.name,
      project_id: e.name,
      name: e.name,
      tasks_total: e.value,
    }));
  }, [projects, statsData]);

  const usingFallback = !projects || projects.length === 0;
  const source = usingFallback ? fallbackProjects : projects;

  const statusCounts = useMemo(() => {
    const acc: Record<StatusFilter, number> = {
      all: source.length,
      active: 0,
      paused: 0,
      archived: 0,
    };
    for (const p of source) {
      const key = String(p.status ?? "").toLowerCase() as StatusFilter;
      if (key === "active" || key === "paused" || key === "archived") {
        acc[key] += 1;
      }
    }
    return acc;
  }, [source]);

  const rows = useMemo(() => {
    let list = source.slice();
    if (statusFilter !== "all") {
      list = list.filter(
        (p) => String(p.status ?? "").toLowerCase() === statusFilter,
      );
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) =>
        pickStr(p.name, p.project_id, p.id).toLowerCase().includes(q),
      );
    }
    list.sort((a, b) => {
      switch (sort) {
        case "tasks":
          return pickNum(b.tasks_total) - pickNum(a.tasks_total);
        case "success": {
          const ra =
            pickNum(a.tasks_total) > 0
              ? pickNum(a.tasks_completed) / pickNum(a.tasks_total)
              : 0;
          const rb =
            pickNum(b.tasks_total) > 0
              ? pickNum(b.tasks_completed) / pickNum(b.tasks_total)
              : 0;
          return rb - ra;
        }
        case "name":
          return pickStr(a.name, a.project_id).localeCompare(
            pickStr(b.name, b.project_id),
          );
        case "activity":
        default: {
          const ta = a.last_activity
            ? new Date(String(a.last_activity)).getTime()
            : 0;
          const tb = b.last_activity
            ? new Date(String(b.last_activity)).getTime()
            : 0;
          return tb - ta;
        }
      }
    });
    return list;
  }, [source, statusFilter, search, sort]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        subtitle={
          source.length > 0
            ? `${source.length} workspace${source.length === 1 ? "" : "s"} under the agent's supervision`
            : "Active workspaces under the agent's supervision"
        }
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      {/* Toolbar — search + status chips + sort */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search projects…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-0.5">
            {STATUS_FILTERS.map((f) => {
              const isActive = statusFilter === f.key;
              const count = statusCounts[f.key];
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {f.label}
                  {count > 0 ? (
                    <span
                      className={cn(
                        "rounded px-1 text-[10px] tabular-nums",
                        isActive
                          ? "bg-primary-foreground/20"
                          : "bg-muted-foreground/15",
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-9 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>
                Sort: {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {usingFallback && fallbackProjects.length > 0 ? (
        <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/5 px-4 py-3 text-xs">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
          <div>
            <div className="font-semibold text-warning">Showing limited data</div>
            <div className="mt-0.5 text-muted-foreground">
              <code className="font-mono">GET /api/projects</code> is not reachable —
              cards are derived from <code className="font-mono">tasks.by_project</code>{" "}
              and only show task counts.
            </div>
          </div>
        </div>
      ) : null}

      {isError && (!projects || projects.length === 0) && fallbackProjects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">No projects endpoint</h2>
              <p className="max-w-md text-sm text-muted-foreground">
                Backend doesn't expose{" "}
                <code className="font-mono">GET /api/projects</code> yet. Expected shape:{" "}
                <code className="font-mono">{`{ projects: Project[] }`}</code> or a bare
                array.
              </p>
            </div>
            <Button onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <Card>
          <div className="divide-y divide-border">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-[68px] w-full rounded-none" />
            ))}
          </div>
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Inbox className="h-5 w-5" />
            </div>
            <div className="text-sm font-medium text-foreground">
              {search.trim() ? "No matches" : "No projects yet"}
            </div>
            <div className="max-w-sm text-xs text-muted-foreground">
              {search.trim()
                ? `Nothing matches "${search.trim()}". Try clearing the search or changing the status filter.`
                : "Projects will appear here once the agent has been registered against a workspace."}
            </div>
            {(search.trim() || statusFilter !== "all") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                }}
              >
                Clear filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {/* Header — column titles only on lg+ */}
          <div className="hidden grid-cols-[minmax(220px,2fr)_minmax(160px,1.4fr)_120px_120px_minmax(120px,1fr)_24px] items-center gap-4 border-b border-border bg-muted/40 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground lg:grid">
            <div>Project</div>
            <div>Success</div>
            <div className="text-right">Tasks</div>
            <div className="text-right">Spent</div>
            <div className="text-right">Last activity</div>
            <div />
          </div>
          <div className="divide-y divide-border">
            {rows.map((p, i) => (
              <ProjectRow
                key={pickStr(p.id, p.project_id) || String(i)}
                project={p}
              />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

/**
 * Compact list row for the projects page. The same data lives here that used
 * to be in the project card, just denser: avatar + name on the left, success
 * gauge in the middle, tasks count, spent, last activity, hover chevron.
 */
function ProjectRow({ project }: { project: Project }) {
  const id = pickStr(project.project_id, project.id);
  const name = pickStr(project.name, project.project_id, project.id) || "Untitled";
  const total = pickNum(project.tasks_total);
  const completed = pickNum(project.tasks_completed);
  const failed = pickNum(project.tasks_failed);
  const queued = pickNum(project.tasks_queued);
  const processing = pickNum(project.tasks_processing);
  const pending = queued + processing;
  const spent = pickNum(project.spent);
  const successRate = total > 0 ? completed / total : 0;
  const hasTasks = total > 0;

  const tone = avatarTone(name);
  const initials = projectInitials(name);

  return (
    <Link
      to={`/projects/${encodeURIComponent(id)}`}
      className="group grid grid-cols-1 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:grid-cols-[minmax(220px,2fr)_minmax(160px,1.4fr)_120px_120px_minmax(120px,1fr)_24px] lg:gap-4"
    >
      {/* Project — avatar + name + status pill */}
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[12px] font-bold tracking-wide",
            tone,
          )}
        >
          {initials}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="truncate text-[14px] font-semibold text-foreground">
              {name}
            </div>
            {project.status ? (
              <StatusDot status={String(project.status)} />
            ) : null}
          </div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">
            {id || "—"}
          </div>
        </div>
      </div>

      {/* Success — number + stacked bar */}
      <div className="min-w-0">
        {hasTasks ? (
          <>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-semibold tabular-nums text-foreground">
                {formatPercent(successRate)}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {formatNumber(completed)} / {formatNumber(failed)}{" "}
                <span className="text-muted-foreground/60">done / failed</span>
              </span>
            </div>
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
              {completed > 0 ? (
                <span
                  className="block h-full bg-success"
                  style={{ width: `${(completed / total) * 100}%` }}
                />
              ) : null}
              {pending > 0 ? (
                <span
                  className="block h-full bg-primary"
                  style={{ width: `${(pending / total) * 100}%` }}
                />
              ) : null}
              {failed > 0 ? (
                <span
                  className="block h-full bg-destructive"
                  style={{ width: `${(failed / total) * 100}%` }}
                />
              ) : null}
            </div>
          </>
        ) : (
          <span className="text-[11px] text-muted-foreground">No tasks yet</span>
        )}
      </div>

      {/* Tasks total */}
      <div className="text-left tabular-nums lg:text-right">
        <span className="lg:hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Tasks{" "}
        </span>
        <span className="text-[13px] font-semibold text-foreground">
          {formatNumber(total)}
        </span>
      </div>

      {/* Spent */}
      <div className="text-left tabular-nums lg:text-right">
        <span className="lg:hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Spent{" "}
        </span>
        <span className="text-[13px] font-medium text-foreground/90">
          {formatMoney(spent)}
        </span>
      </div>

      {/* Last activity */}
      <div className="text-left text-[12px] text-muted-foreground lg:text-right">
        <span className="lg:hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Updated{" "}
        </span>
        {project.last_activity ? (
          <span title={String(project.last_activity)}>
            {formatRelative(String(project.last_activity))}
          </span>
        ) : (
          <span className="text-muted-foreground/60">—</span>
        )}
      </div>

      {/* Chevron */}
      <div className="hidden justify-end lg:flex">
        <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-50 transition-all group-hover:translate-x-0.5 group-hover:opacity-100 group-hover:text-foreground" />
      </div>
    </Link>
  );
}

/** Compact status indicator next to the project name. */
function StatusDot({ status }: { status: string }) {
  const k = status.toLowerCase();
  const color =
    k === "active"
      ? "bg-success"
      : k === "paused"
        ? "bg-warning"
        : k === "archived"
          ? "bg-muted-foreground/60"
          : "bg-muted-foreground/60";
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
      title={status}
    >
      <span className={cn("inline-block h-1.5 w-1.5 rounded-full", color)} />
      {status}
    </span>
  );
}

function ProjectDetail({ projectId }: { projectId: string }) {
  const navigate = useNavigate();
  const decoded = decodeURIComponent(projectId);
  const statsQuery = useStats({ project_id: decoded }, true);
  const tasksQuery = useTasks({ project_id: decoded, limit: 25 });
  const projectQuery = useProject(decoded);

  const data = statsQuery.data;
  const tasksBlock = data?.tasks;
  const tokens = data?.tokens;
  const financial = data?.financial;
  const project = projectQuery.data;
  const isError = statsQuery.isError;
  const allTasks = tasksQuery.data?.tasks ?? [];
  const timeline =
    data?.timeline && data.timeline.length > 0
      ? data.timeline
      : buildTimelineFromTasks(allTasks);

  const name = pickStr(project?.name, decoded);
  const tone = avatarTone(name);
  const initials = projectInitials(name);

  const total = pickNum(tasksBlock?.total);
  const completed = pickNum(tasksBlock?.completed);
  const failed = pickNum(tasksBlock?.failed);
  const queued = pickNum(tasksBlock?.queued);
  const processing = pickNum(tasksBlock?.processing);
  const pending = queued + processing;
  const successRate = total > 0 ? completed / total : 0;
  const totalTokens =
    (tokens?.input ?? 0) +
    (tokens?.output ?? 0) +
    (tokens?.cache_creation ?? 0) +
    (tokens?.cache_read ?? 0);

  return (
    <div className="space-y-6">
      <div className="-mb-2">
        <Button variant="ghost" size="sm" onClick={() => navigate("/projects")}>
          <ArrowLeft className="h-4 w-4" />
          All projects
        </Button>
      </div>

      {/* Hero — name, status, gitlab, KPI strip — all in one card */}
      <Card>
        <div className="flex flex-col gap-5 p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4 min-w-0">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-[15px] font-bold tracking-wide",
                tone,
              )}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-[22px] font-semibold tracking-tight leading-tight text-foreground">
                  {name}
                </h1>
                {project?.status ? (
                  <StatusDot status={String(project.status)} />
                ) : null}
              </div>
              <div className="mt-1 truncate font-mono text-[12px] text-muted-foreground">
                {decoded}
              </div>
              {/* Inline meta — gitlab / kanban / model / created */}
              {project ? <MetaInline project={project} /> : null}
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              statsQuery.refetch();
              tasksQuery.refetch();
            }}
            className="self-start shrink-0"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>

        {/* KPI strip across the bottom of the hero */}
        <div className="grid grid-cols-2 divide-y divide-border border-t border-border md:grid-cols-4 md:divide-x md:divide-y-0">
          <KpiCell
            label="Tasks"
            value={formatNumber(total)}
            sub={
              project?.last_activity
                ? `updated ${formatRelative(String(project.last_activity))}`
                : "—"
            }
          />
          <KpiCell
            label="Success rate"
            value={total > 0 ? formatPercent(successRate) : "—"}
            sub={`${formatNumber(completed)} done · ${formatNumber(failed)} failed`}
            tone="success"
          />
          <KpiCell
            label="Tokens"
            value={formatNumber(totalTokens)}
            sub={`in ${formatNumber(tokens?.input)} · out ${formatNumber(tokens?.output)}`}
          />
          <KpiCell
            label="Spent"
            value={formatMoney(financial?.spent)}
            sub={pending > 0 ? `${formatNumber(pending)} in progress` : undefined}
            tone="warning"
          />
        </div>
      </Card>

      {isError ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Couldn't load tasks for this project.
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Charts row */}
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <TimelineChart timeline={timeline} />
            <TaskStatusChart tasks={tasksBlock} />
          </section>

          {/* Tasks */}
          <section>
            <ChartCard
              title="Recent tasks"
              description={`Showing latest ${Math.min(25, allTasks.length)} of ${formatNumber(tasksBlock?.total ?? allTasks.length)}`}
            >
              {tasksQuery.isError ? (
                <EmptyChart message="GET /api/tasks not available" />
              ) : allTasks.length === 0 ? (
                <EmptyChart message="No tasks yet" />
              ) : (
                <div className="overflow-hidden rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Task</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Tokens</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                        <TableHead className="text-right">Updated</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allTasks.map((t, i) => (
                        <TaskRow
                          key={pickStr(t.id, t.task_id) || String(i)}
                          task={t}
                          onClick={() =>
                            navigate(`/tasks/${encodeURIComponent(t.id)}`)
                          }
                        />
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </ChartCard>
          </section>
        </>
      )}
    </div>
  );
}

/** Single KPI cell shown in the hero strip of the project detail page. */
function KpiCell({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "success" | "warning";
}) {
  const valueClass =
    tone === "success"
      ? "text-success"
      : tone === "warning"
        ? "text-warning"
        : "text-foreground";
  return (
    <div className="px-6 py-4">
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </div>
      <div className={cn("mt-0.5 text-[22px] font-semibold tabular-nums", valueClass)}>
        {value}
      </div>
      {sub ? (
        <div className="mt-0.5 text-[11px] text-muted-foreground truncate">{sub}</div>
      ) : null}
    </div>
  );
}

/** Compact inline meta row under the project title — replaces the old
 *  6-column "ProjectMeta" card. */
function MetaInline({ project }: { project: Project }) {
  const chips: React.ReactNode[] = [];
  if (project.gitlab_url) {
    chips.push(
      <a
        key="gitlab"
        href={String(project.gitlab_url)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:text-foreground"
      >
        <GitBranch className="h-3 w-3" />
        {project.gitlab_project_id
          ? `#${project.gitlab_project_id}`
          : "gitlab"}
        <ExternalLink className="h-3 w-3 opacity-60" />
      </a>,
    );
  }
  if (project.kanban_source) {
    chips.push(
      <span
        key="kanban"
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] capitalize text-foreground/80"
      >
        via {String(project.kanban_source)}
      </span>,
    );
  }
  if (project.preferred_model) {
    chips.push(
      <span
        key="model"
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 font-mono text-[11px] text-foreground/80"
      >
        {String(project.preferred_model)}
      </span>,
    );
  }
  if (project.kanban_board_url) {
    chips.push(
      <a
        key="board"
        href={String(project.kanban_board_url)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] text-foreground/80 transition-colors hover:border-primary/40 hover:text-foreground"
      >
        Board
        <ExternalLink className="h-3 w-3 opacity-60" />
      </a>,
    );
  }
  if (project.created_at) {
    chips.push(
      <span
        key="created"
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] text-foreground/70"
      >
        Created {new Date(String(project.created_at)).toLocaleDateString()}
      </span>,
    );
  }

  if (chips.length === 0) return null;

  return <div className="mt-2 flex flex-wrap items-center gap-1.5">{chips}</div>;
}

import { totalTaskTokens, type TaskRecord } from "@/types/task";
import { StatusBadge } from "@/components/common/StatusBadge";

function TaskRow({
  task,
  onClick,
}: {
  task: TaskRecord;
  onClick: () => void;
}) {
  const title = pickStr(task.title, task.id, task.task_id) || "Untitled";
  const updated = pickStr(
    task.updated_at,
    task.completed_at,
    task.started_at,
    task.created_at,
  );
  const tokens = totalTaskTokens(task);
  const cost = pickNum(task.cost);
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
          {task.result?.gitlab_mr_url ? (
            <a
              href={String(task.result.gitlab_mr_url)}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              title="Open the merge request created for this task"
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-success/30 bg-success/10 px-1.5 py-0.5 text-[10.5px] font-semibold text-success transition-colors hover:bg-success/15"
            >
              <GitMerge className="h-3 w-3" />
              MR
            </a>
          ) : null}
        </div>
        <div className="font-mono text-[11px] text-muted-foreground">
          {pickStr(task.id, task.task_id)}
        </div>
      </TableCell>
      <TableCell>
        <StatusBadge status={task.status} />
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {formatNumber(tokens)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {formatMoney(cost)}
      </TableCell>
      <TableCell className="text-right text-xs text-muted-foreground">
        {formatRelative(updated)}
      </TableCell>
    </TableRow>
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
