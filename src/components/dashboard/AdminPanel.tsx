import { useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Hammer,
  Loader2,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useDiagnostics, useRebuildIndexes } from "@/hooks/useAdmin";
import { cn } from "@/lib/utils";

export function AdminPanel() {
  const rebuild = useRebuildIndexes();
  const [showDiag, setShowDiag] = useState(false);
  const diag = useDiagnostics(showDiag);

  const needsRebuild = Boolean(
    diag.data?.task_records?.needs_index_rebuild,
  );
  const sizes = diag.data?.task_records?.by_project_index_sizes ?? {};
  const emptyProjects = Object.entries(sizes).filter(([, v]) => !v);

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">Admin actions</h3>
            <p className="text-xs text-muted-foreground">
              Maintenance tools for the backend indexes
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => rebuild.mutate()}
              disabled={rebuild.isPending}
            >
              {rebuild.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Rebuilding…
                </>
              ) : (
                <>
                  <Hammer className="h-4 w-4" />
                  Rebuild indexes
                </>
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowDiag((v) => !v)}
            >
              <Stethoscope className="h-4 w-4" />
              Diagnostics
              {showDiag ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>

        {/* Rebuild result */}
        {rebuild.isSuccess && !rebuild.isPending ? (
          <div className="flex items-start gap-2 rounded-md border border-success/40 bg-success/10 px-3 py-2 text-xs text-success">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Indexes rebuilt. Stats, projects and tasks queries refreshed.
          </div>
        ) : null}
        {rebuild.isError ? (
          <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {rebuild.error instanceof Error
              ? rebuild.error.message
              : "Rebuild failed."}
          </div>
        ) : null}

        {/* Diagnostics */}
        {showDiag ? (
          <div className="space-y-3 rounded-md border border-border bg-muted/30 p-3">
            {diag.isLoading ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading diagnostics…
              </div>
            ) : diag.isError ? (
              <div className="text-xs text-destructive">
                {diag.error instanceof Error
                  ? diag.error.message
                  : "Diagnostics unavailable"}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold">Index health:</span>
                  {needsRebuild ? (
                    <Badge variant="warning">needs rebuild</Badge>
                  ) : (
                    <Badge variant="success">healthy</Badge>
                  )}
                  {emptyProjects.length > 0 ? (
                    <Badge variant="secondary">
                      {emptyProjects.length} empty project index
                      {emptyProjects.length === 1 ? "" : "es"}
                    </Badge>
                  ) : null}
                </div>

                {(diag.data?.hints ?? []).length > 0 ? (
                  <div className="space-y-1 rounded-md bg-card p-3 text-xs">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Hints
                    </div>
                    {(diag.data?.hints ?? []).map((h, i) => (
                      <div key={i} className="text-foreground">
                        — {h}
                      </div>
                    ))}
                  </div>
                ) : null}

                {Object.keys(sizes).length > 0 ? (
                  <ProjectSizeBreakdown sizes={sizes} />
                ) : null}

                <details className="text-xs">
                  <summary className="cursor-pointer select-none text-muted-foreground hover:text-foreground">
                    Raw JSON
                  </summary>
                  <pre className="mt-2 max-h-72 overflow-auto rounded-md bg-card p-3 text-[11px] leading-relaxed">
                    {JSON.stringify(diag.data, null, 2)}
                  </pre>
                </details>
              </>
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ProjectSizeBreakdown({ sizes }: { sizes: Record<string, number> }) {
  const entries = Object.entries(sizes).sort(
    ([, a], [, b]) => (b ?? 0) - (a ?? 0),
  );
  return (
    <div className="rounded-md bg-card p-3">
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        Project index sizes
      </div>
      <div className="grid grid-cols-1 gap-1 text-xs sm:grid-cols-2 lg:grid-cols-3">
        {entries.map(([name, count]) => (
          <div
            key={name}
            className={cn(
              "flex items-center justify-between rounded px-2 py-1",
              count === 0
                ? "bg-warning/10 text-warning"
                : "bg-muted text-foreground",
            )}
          >
            <span className="truncate font-mono text-[11px]">{name}</span>
            <span className="ml-2 tabular-nums">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
