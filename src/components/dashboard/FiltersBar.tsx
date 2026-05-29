import { useEffect, useMemo, useState } from "react";
import { CalendarRange, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { StatsFilters } from "@/types/stats";

interface Props {
  value: StatsFilters;
  onChange: (next: StatsFilters) => void;
}

type Preset = "today" | "7d" | "30d" | "custom";

const PRESETS: Array<{ key: Preset; label: string }> = [
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "custom", label: "Custom" },
];

function toISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function rangeFromPreset(preset: Preset): {
  start_date?: string;
  end_date?: string;
} {
  const today = new Date();
  const end = toISO(today);
  if (preset === "today") return { start_date: end, end_date: end };
  if (preset === "7d") {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return { start_date: toISO(d), end_date: end };
  }
  if (preset === "30d") {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return { start_date: toISO(d), end_date: end };
  }
  return {};
}

export function FiltersBar({ value, onChange }: Props) {
  const [preset, setPreset] = useState<Preset>("custom");
  const [draft, setDraft] = useState<StatsFilters>(value);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const activeCount = useMemo(
    () =>
      [draft.start_date, draft.end_date, draft.project_id, draft.user_id].filter(
        Boolean,
      ).length,
    [draft],
  );

  const applyPreset = (next: Preset) => {
    setPreset(next);
    if (next === "custom") return;
    const range = rangeFromPreset(next);
    const merged = { ...draft, ...range };
    setDraft(merged);
    onChange(merged);
  };

  const applyCustom = () => {
    setPreset("custom");
    onChange(draft);
  };

  const reset = () => {
    setPreset("custom");
    setDraft({});
    onChange({});
  };

  return (
    <div className="rounded-xl border border-border bg-card p-2 shadow-sm">
      {/* Mobile: stacked rows. Desktop: single wrap row. */}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-1.5">
        {/* Top row on mobile = Period label + action buttons. On desktop these
            stay inline with the chip group. */}
        <div className="flex items-center justify-between gap-2 sm:contents">
          <div className="flex items-center gap-2 pl-1 pr-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:pl-2">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Period
          </div>

          {/* Action buttons — mobile only, sit next to the Period label. */}
          <div className="flex items-center gap-1 sm:hidden">
            <Button
              variant={expanded ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setExpanded((v) => !v)}
              className="h-7 gap-1.5 px-2 text-[11px]"
            >
              More
              {activeCount > 0 && (
                <Badge variant="default" className="h-4 px-1 text-[10px]">
                  {activeCount}
                </Badge>
              )}
            </Button>
            {activeCount > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={reset}
                className="h-7 w-7"
                aria-label="Reset filters"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Preset chips — full-width horizontal scroll on mobile, wraps on
            desktop. `whitespace-nowrap` + `shrink-0` keep each chip on one
            line, scrollbar-thin gives a subtle indicator. */}
        <div className="flex w-full items-center gap-1 overflow-x-auto rounded-lg bg-muted/60 p-1 scrollbar-thin sm:w-auto sm:flex-1 sm:flex-wrap sm:overflow-visible">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              onClick={() => applyPreset(p.key)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                preset === p.key
                  ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Action buttons — desktop only (mobile copies are above). */}
        <div className="hidden items-center gap-1.5 sm:flex">
          <Button
            variant={expanded ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setExpanded((v) => !v)}
            className="gap-1.5"
          >
            More filters
            {activeCount > 0 && (
              <Badge variant="default" className="h-5 px-1.5 text-[10px]">
                {activeCount}
              </Badge>
            )}
          </Button>
          {activeCount > 0 && (
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="mt-2 grid grid-cols-1 gap-2 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Start date" icon={<CalendarRange className="h-3 w-3" />}>
            <Input
              type="date"
              value={draft.start_date ?? ""}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  start_date: e.target.value || undefined,
                }))
              }
            />
          </Field>
          <Field label="End date" icon={<CalendarRange className="h-3 w-3" />}>
            <Input
              type="date"
              value={draft.end_date ?? ""}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  end_date: e.target.value || undefined,
                }))
              }
            />
          </Field>
          <Field label="Project">
            <Input
              placeholder="project_id"
              value={draft.project_id ?? ""}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  project_id: e.target.value || undefined,
                }))
              }
            />
          </Field>
          <Field label="User">
            <Input
              placeholder="user_id"
              value={draft.user_id ?? ""}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  user_id: e.target.value || undefined,
                }))
              }
            />
          </Field>
          <div className="flex items-end">
            <Button size="sm" className="w-full" onClick={applyCustom}>
              Apply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {icon}
        {label}
      </span>
      {children}
    </label>
  );
}
