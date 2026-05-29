import type { TooltipProps } from "recharts";

interface Props extends TooltipProps<number, string> {
  formatter?: (value: number, name?: string) => string;
}

export function ChartTooltip({ active, payload, label, formatter }: Props) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      {label != null && (
        <div className="mb-1 font-semibold text-foreground">{String(label)}</div>
      )}
      <div className="space-y-1">
        {payload.map((entry, i) => {
          const value = typeof entry.value === "number" ? entry.value : 0;
          const name = entry.name ?? entry.dataKey ?? "";
          return (
            <div key={i} className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: entry.color ?? "currentColor" }}
              />
              <span className="capitalize text-muted-foreground">{String(name)}</span>
              <span className="ml-auto font-semibold tabular-nums text-foreground">
                {formatter ? formatter(value, String(name)) : value.toLocaleString()}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
