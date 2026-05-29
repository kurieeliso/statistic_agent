import { useState } from "react";
import {
  AlertTriangle,
  Boxes,
  Check,
  ChevronDown,
  CircleDashed,
  Loader2,
  Pencil,
  Plug,
  RefreshCw,
  ServerCrash,
  ShieldCheck,
  ShieldOff,
  Wrench,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  useIntegrations,
  useRefreshIntegrations,
} from "@/hooks/useIntegrations";
import { useSetBudget } from "@/hooks/useAdmin";
import { AdminPanel } from "@/components/dashboard/AdminPanel";
import { cn, formatMoney, formatNumber } from "@/lib/utils";
import type {
  ProviderEntry,
  ProviderStatus,
  TrackerEntry,
} from "@/types/integrations";

const FALLBACK_ENV_VAR: Record<string, string> = {
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
  google: "GOOGLE_API_KEY",
  gitlab: "GITLAB_AGENT_TOKEN",
  jira: "JIRA_API_TOKEN",
  trello: "TRELLO_TOKEN",
};

/* ====================================================================== */
/*  Page                                                                   */
/* ====================================================================== */

export function IntegrationsPage() {
  const { data, isLoading, isError, refetch } = useIntegrations();
  const refreshMutation = useRefreshIntegrations();
  const [adminOpen, setAdminOpen] = useState(false);

  const providers = data?.providers ?? [];
  const trackers = data?.trackers ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        subtitle="LLM providers and external trackers connected to the agent"
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
          >
            <RefreshCw
              className={cn(
                "h-4 w-4",
                refreshMutation.isPending && "animate-spin",
              )}
            />
            Refresh balances
          </Button>
        }
      />

      {isError ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
              <ServerCrash className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold">
              Integrations endpoint unreachable
            </h2>
            <Button onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* LLM PROVIDERS */}
          <section className="space-y-3">
            <SectionHeader
              icon={<Plug className="h-3.5 w-3.5" />}
              title="LLM providers"
              count={providers.length}
              hint="Model access (status) and billing access (balance) are tracked separately"
            />
            {isLoading ? (
              <SkeletonList count={3} />
            ) : providers.length === 0 ? (
              <EmptyRow message="No providers reported by the backend." />
            ) : (
              <Card className="overflow-hidden">
                <div className="divide-y divide-border">
                  {providers.map((p) => (
                    <ProviderRow key={p.id} provider={p} />
                  ))}
                </div>
              </Card>
            )}
          </section>

          {/* TRACKERS */}
          <section className="space-y-3">
            <SectionHeader
              icon={<Boxes className="h-3.5 w-3.5" />}
              title="Trackers"
              count={trackers.length}
              hint="Task sources (Jira, Trello, GitLab)"
            />
            {isLoading ? (
              <SkeletonList count={3} />
            ) : trackers.length === 0 ? (
              <EmptyRow message="No trackers reported by the backend." />
            ) : (
              <Card className="overflow-hidden">
                <div className="divide-y divide-border">
                  {trackers.map((t) => (
                    <TrackerRow key={t.id} tracker={t} />
                  ))}
                </div>
              </Card>
            )}
          </section>

          {/* ADMIN */}
          <section className="space-y-3">
            <button
              type="button"
              onClick={() => setAdminOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-muted/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Wrench className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-foreground">
                    Admin tools
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Maintenance actions — run after deploys or when counters look off
                  </div>
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-muted-foreground transition-transform",
                  adminOpen && "rotate-180",
                )}
              />
            </button>
            {adminOpen ? <AdminPanel /> : null}
          </section>
        </>
      )}
    </div>
  );
}

/* ====================================================================== */
/*  Provider row                                                            */
/* ====================================================================== */

function ProviderRow({ provider }: { provider: ProviderEntry }) {
  const modelOk = provider.status === "ok";
  const balance = provider.balance;
  const budget = provider.budget;
  const used =
    budget && budget > 0 && balance != null
      ? Math.max(0, Math.min(1, 1 - balance / budget))
      : 0;
  const billingNotConfigured =
    provider.balance_source === "not_configured" ||
    (balance == null && provider.balance_source !== "live-no-budget");

  const [expanded, setExpanded] = useState(false);
  const hasDetails =
    Boolean(
      provider.balance_error ||
        (provider.models && provider.models.length > 0) ||
        !modelOk ||
        billingNotConfigured,
    );

  return (
    <div className={cn("transition-colors", !modelOk && "opacity-95")}>
      {/* Row */}
      <div className="grid grid-cols-1 items-center gap-4 px-4 py-3 lg:grid-cols-[minmax(220px,1.4fr)_minmax(220px,1.6fr)_180px_120px_minmax(140px,auto)] lg:gap-6">
        {/* Identity */}
        <div className="flex items-center gap-3 min-w-0">
          <ProviderAvatar id={provider.id} variant="provider" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="truncate text-[14px] font-semibold text-foreground">
                {provider.name}
              </div>
              <StatusPill status={provider.status} />
            </div>
            <div className="truncate text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              {provider.type}
              {provider.organization?.name ? (
                <span className="ml-2 normal-case tracking-normal text-muted-foreground/70">
                  · {provider.organization.name}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Billing — balance + budget bar */}
        <div className="min-w-0">
          {billingNotConfigured ? (
            <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <ShieldOff className="h-3.5 w-3.5" />
              <span>Billing not configured</span>
            </div>
          ) : provider.balance_source === "live-no-budget" ? (
            <div className="space-y-1">
              <div className="flex items-baseline gap-2">
                <span className="text-[15px] font-semibold tabular-nums text-foreground">
                  <SpentValue provider={provider} />
                </span>
                <span className="text-[11px] text-muted-foreground">spent</span>
              </div>
              <div className="text-[11px] text-warning">
                Set <code className="font-mono">{provider.id.toUpperCase()}_BUDGET</code>{" "}
                to compute remaining balance
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-baseline gap-2">
                <span className="text-[18px] font-semibold tabular-nums text-foreground">
                  {balance != null ? formatMoney(balance) : "—"}
                </span>
                {budget && budget > 0 ? (
                  <span className="text-[11px] text-muted-foreground">
                    of {formatMoney(budget)}
                  </span>
                ) : null}
                <BillingPill provider={provider} />
              </div>
              {budget && budget > 0 ? (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      used > 0.85 ? "bg-destructive" : "bg-primary",
                    )}
                    style={{ width: `${Math.round(used * 100)}%` }}
                  />
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Calls / Errors */}
        <div className="flex items-center gap-4 text-[12px]">
          <Mini
            label="Calls today"
            value={modelOk ? formatNumber(provider.calls_today) : "—"}
          />
          <Mini
            label="Errors"
            value={modelOk ? formatNumber(provider.errors_today) : "—"}
            tone={
              (provider.errors_today ?? 0) > 0 && modelOk
                ? "destructive"
                : "default"
            }
          />
        </div>

        {/* Updated */}
        <div className="text-[11px] text-muted-foreground tabular-nums">
          {relTime(provider.last_updated) || "—"}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-1.5">
          <BudgetEditor
            providerId={provider.id}
            currentBudget={provider.budget ?? null}
          />
          {hasDetails ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label={expanded ? "Collapse" : "Expand"}
            >
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  expanded && "rotate-180",
                )}
              />
            </button>
          ) : null}
        </div>
      </div>

      {/* Expandable details */}
      {hasDetails && expanded ? (
        <div className="space-y-3 border-t border-border bg-muted/30 px-4 py-3 text-xs">
          {!modelOk ? (
            <NotConfiguredHint
              providerId={provider.id}
              envVar={provider.missing_env_var}
              label="Model API key missing"
              hint="The agent can't call this provider's models until the key is set."
            />
          ) : null}

          {billingNotConfigured ? (
            <NotConfiguredHint
              providerId={provider.id}
              envVar={undefined}
              label="Billing API not configured"
              hint={
                provider.balance_error ??
                "Backend can't pull live spend from this provider."
              }
            />
          ) : null}

          {provider.balance_error ? (
            <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-destructive">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="break-words">{provider.balance_error}</span>
            </div>
          ) : null}

          {provider.models && provider.models.length > 0 ? (
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Models
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {provider.models.map((m) => (
                  <span
                    key={m}
                    className="rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10.5px] text-foreground/85"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/* ====================================================================== */
/*  Tracker row                                                            */
/* ====================================================================== */

function TrackerRow({ tracker }: { tracker: TrackerEntry }) {
  const notConfigured = tracker.status === "not_configured";
  const [expanded, setExpanded] = useState(false);
  const hasDetails = Boolean(tracker.last_error || notConfigured);

  return (
    <div className={cn("transition-colors", notConfigured && "opacity-80")}>
      <div className="grid grid-cols-1 items-center gap-4 px-4 py-3 lg:grid-cols-[minmax(220px,1.4fr)_1fr_180px_120px_minmax(140px,auto)] lg:gap-6">
        <div className="flex items-center gap-3 min-w-0">
          <ProviderAvatar id={tracker.id} variant="tracker" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="truncate text-[14px] font-semibold capitalize text-foreground">
                {tracker.name ?? tracker.id}
              </div>
              <StatusPill status={tracker.status} />
            </div>
            <div className="truncate text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              tracker
            </div>
          </div>
        </div>

        {/* Empty middle for trackers — no billing */}
        <div />

        <div className="flex items-center gap-4 text-[12px]">
          <Mini
            label="Calls today"
            value={
              tracker.status === "ok" ? formatNumber(tracker.calls_today) : "—"
            }
          />
          <Mini
            label="Errors"
            value={
              tracker.status === "ok" ? formatNumber(tracker.errors_today) : "—"
            }
            tone={
              (tracker.errors_today ?? 0) > 0 && tracker.status === "ok"
                ? "destructive"
                : "default"
            }
          />
        </div>

        <div className="text-[11px] text-muted-foreground">—</div>

        <div className="flex items-center justify-end gap-1.5">
          {hasDetails ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label={expanded ? "Collapse" : "Expand"}
            >
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  expanded && "rotate-180",
                )}
              />
            </button>
          ) : null}
        </div>
      </div>

      {hasDetails && expanded ? (
        <div className="space-y-3 border-t border-border bg-muted/30 px-4 py-3 text-xs">
          {tracker.last_error ? (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-destructive">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em]">
                Last error
              </div>
              <div className="mt-0.5 break-words font-mono text-[11px]">
                {tracker.last_error}
              </div>
            </div>
          ) : null}
          {notConfigured ? (
            <NotConfiguredHint
              providerId={tracker.id}
              envVar={undefined}
              label="Tracker not configured"
              hint="Set the corresponding token on the agent env to enable."
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/* ====================================================================== */
/*  Bits                                                                   */
/* ====================================================================== */

function SectionHeader({
  icon,
  title,
  hint,
  count,
}: {
  icon?: React.ReactNode;
  title: string;
  hint?: string;
  count?: number;
}) {
  return (
    <div className="flex items-end justify-between">
      <div>
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {icon}
          {title}
          {typeof count === "number" ? (
            <span className="ml-1 rounded bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-foreground/70">
              {count}
            </span>
          ) : null}
        </div>
        {hint ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

function Mini({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "destructive";
}) {
  return (
    <div>
      <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </div>
      <div
        className={cn(
          "text-[14px] font-semibold tabular-nums",
          tone === "destructive" ? "text-destructive" : "text-foreground",
        )}
      >
        {value}
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: ProviderStatus }) {
  const meta: Record<
    ProviderStatus,
    { label: string; cls: string; icon: React.ReactNode }
  > = {
    ok: {
      label: "Connected",
      cls: "bg-success/15 text-success",
      icon: <Check className="h-3 w-3" />,
    },
    degraded: {
      label: "Degraded",
      cls: "bg-warning/20 text-warning",
      icon: <AlertTriangle className="h-3 w-3" />,
    },
    down: {
      label: "Down",
      cls: "bg-destructive/15 text-destructive",
      icon: <AlertTriangle className="h-3 w-3" />,
    },
    error: {
      label: "Error",
      cls: "bg-destructive/15 text-destructive",
      icon: <AlertTriangle className="h-3 w-3" />,
    },
    not_configured: {
      label: "Not configured",
      cls: "bg-muted text-muted-foreground",
      icon: <CircleDashed className="h-3 w-3" />,
    },
  };
  const m = meta[status] ?? meta.not_configured;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium",
        m.cls,
      )}
    >
      {m.icon}
      {m.label}
    </span>
  );
}

function BillingPill({ provider }: { provider: ProviderEntry }) {
  const source = provider.balance_source;
  const baseCls =
    "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium";
  if (source === "live") {
    return (
      <span
        className={cn(baseCls, "border-success/30 bg-success/10 text-success")}
      >
        <ShieldCheck className="h-3 w-3" />
        live
      </span>
    );
  }
  if (source === "live-no-budget") {
    return (
      <span
        className={cn(baseCls, "border-warning/40 bg-warning/10 text-warning")}
      >
        <ShieldCheck className="h-3 w-3" />
        live · no budget
      </span>
    );
  }
  if (source === "fallback") {
    return (
      <span
        className={cn(baseCls, "border-warning/40 bg-warning/10 text-warning")}
      >
        <ShieldOff className="h-3 w-3" />
        fallback
      </span>
    );
  }
  if (source === "error") {
    return (
      <span
        className={cn(
          baseCls,
          "border-destructive/40 bg-destructive/10 text-destructive",
        )}
      >
        <ShieldOff className="h-3 w-3" />
        error
      </span>
    );
  }
  return null;
}

function NotConfiguredHint({
  providerId,
  envVar,
  label,
  hint,
}: {
  providerId: string;
  envVar: string | null | undefined;
  label: string;
  hint: string;
}) {
  const resolvedEnv = envVar ?? FALLBACK_ENV_VAR[providerId];
  return (
    <div className="rounded-md border border-dashed border-border bg-background px-3 py-2 text-muted-foreground">
      <div className="font-medium text-foreground">{label}</div>
      <div className="mt-1">
        Set{" "}
        {resolvedEnv ? (
          <code className="font-mono text-foreground">{resolvedEnv}</code>
        ) : (
          "the corresponding environment variable"
        )}{" "}
        on the agent backend.{" "}
        <span className="text-muted-foreground/80">{hint}</span>
      </div>
    </div>
  );
}

function BudgetEditor({
  providerId,
  currentBudget,
}: {
  providerId: string;
  currentBudget: number | null;
}) {
  const setBudget = useSetBudget();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string>(
    currentBudget != null ? String(currentBudget) : "",
  );

  const startEdit = () => {
    setDraft(currentBudget != null ? String(currentBudget) : "");
    setEditing(true);
  };

  const save = () => {
    const v = parseFloat(draft.replace(",", "."));
    if (Number.isFinite(v) && v >= 0) {
      setBudget.mutate(
        { provider: providerId, value: v > 0 ? v : null },
        { onSuccess: () => setEditing(false) },
      );
    } else {
      setEditing(false);
    }
  };

  const cancel = () => setEditing(false);

  if (editing) {
    return (
      <div className="inline-flex items-center gap-1">
        <span className="text-[11px] text-muted-foreground">$</span>
        <Input
          autoFocus
          type="number"
          step="0.01"
          inputMode="decimal"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") cancel();
          }}
          placeholder="8.01"
          disabled={setBudget.isPending}
          className="h-7 w-24 text-[12px]"
        />
        <button
          onClick={save}
          disabled={setBudget.isPending}
          className="rounded p-0.5 text-success hover:bg-success/10"
        >
          {setBudget.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          onClick={cancel}
          disabled={setBudget.isPending}
          className="rounded p-0.5 text-muted-foreground hover:bg-muted"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={startEdit}
      className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
    >
      <Pencil className="h-3 w-3" />
      {currentBudget != null ? "Edit budget" : "Set budget"}
    </button>
  );
}

function SpentValue({ provider }: { provider: ProviderEntry }) {
  const budget = provider.budget;
  const balance = provider.balance;
  const inferred =
    typeof budget === "number" && typeof balance === "number"
      ? Math.max(0, budget - balance)
      : null;
  return <span>{inferred != null ? formatMoney(inferred) : "—"}</span>;
}

/** Stable color picker for the avatar tile based on provider id. */
const AVATAR_PALETTE = [
  "bg-blue-500/15 text-blue-600 dark:text-blue-300",
  "bg-violet-500/15 text-violet-600 dark:text-violet-300",
  "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  "bg-amber-500/15 text-amber-600 dark:text-amber-300",
  "bg-rose-500/15 text-rose-600 dark:text-rose-300",
  "bg-cyan-500/15 text-cyan-600 dark:text-cyan-300",
] as const;

function avatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1)
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

function ProviderAvatar({
  id,
  variant,
}: {
  id: string;
  variant: "provider" | "tracker";
}) {
  return (
    <div
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold tracking-wide",
        avatarTone(id),
      )}
    >
      {id.slice(0, 2).toUpperCase()}
      <span className="sr-only">
        {variant === "provider" ? "provider" : "tracker"}
      </span>
    </div>
  );
}

function EmptyRow({ message }: { message: string }) {
  return (
    <Card>
      <CardContent className="py-8 text-center text-sm text-muted-foreground">
        {message}
      </CardContent>
    </Card>
  );
}

function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <Card>
      <div className="divide-y divide-border">
        {Array.from({ length: count }).map((_, i) => (
          <Skeleton key={i} className="h-[68px] w-full rounded-none" />
        ))}
      </div>
    </Card>
  );
}

function relTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const seconds = Math.round((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h ago`;
  return d.toLocaleDateString();
}
