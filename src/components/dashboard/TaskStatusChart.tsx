import { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import { ChartCard, EmptyChart } from "./ChartCard";
import { useTheme } from "@/store/theme";
import { formatNumber, formatPercent } from "@/lib/utils";
import { CHART_COLORS, STATUS_COLORS } from "@/lib/chart-colors";
import type { TaskStats } from "@/types/stats";

interface Props {
  tasks?: TaskStats;
}

const STATUS_LABELS: Record<string, string> = {
  completed: "Completed",
  processing: "Processing",
  queued: "Queued",
  failed: "Failed",
  cancelled: "Cancelled",
};

/**
 * Status distribution donut — switched from Recharts to Apache ECharts for a
 * smoother feel: per-segment hover scale, rounded corners, themed text and
 * animated draw-in. Center label shows the total tasks.
 */
export function TaskStatusChart({ tasks }: Props) {
  const theme = useTheme((s) => s.theme);

  const by = tasks?.by_status ?? {};
  const data = Object.entries(by)
    .filter(([, v]) => typeof v === "number" && v > 0)
    .map(([name, value]) => ({ name, value: value as number }));

  const total = data.reduce((acc, d) => acc + d.value, 0);

  const option = useMemo(() => {
    const bgColor =
      theme === "dark" ? "hsl(222 30% 10%)" : "hsl(0 0% 100%)";

    return {
      // Tooltip disabled — chart is read-only, the legend on the right shows
      // the same info on every status with proper text.
      tooltip: { show: false },
      legend: { show: false },
      animationDuration: 600,
      animationEasing: "cubicOut" as const,
      series: [
        {
          name: "Task statuses",
          type: "pie" as const,
          radius: ["62%", "92%"],
          center: ["50%", "50%"],
          padAngle: 2,
          // Disable any hover interaction — no scale-up, no highlight,
          // no cursor change.
          silent: true,
          cursor: "default" as const,
          itemStyle: {
            borderRadius: 8,
            borderColor: bgColor,
            borderWidth: 2,
          },
          label: { show: false },
          labelLine: { show: false },
          emphasis: { disabled: true },
          data: data.map((d) => ({
            name: d.name,
            value: d.value,
            itemStyle: {
              color: STATUS_COLORS[d.name] ?? CHART_COLORS.ink600,
            },
          })),
        },
      ],
    };
  }, [data, theme]);

  return (
    <ChartCard
      title="Task statuses"
      description={`Distribution across ${formatNumber(tasks?.total)} tasks`}
    >
      {data.length === 0 ? (
        <EmptyChart
          message="No status breakdown"
          backendField="tasks.by_status"
          expectedShape="{ queued, processing, completed, failed }"
        />
      ) : (
        <div className="flex flex-col items-center gap-5">
          {/* Donut — fixed-square box sized as a % of its container, capped at
              200 px. Always centered so it adapts to any card width without
              ever overflowing. */}
          <div className="relative aspect-square w-full max-w-[200px]">
            <ReactECharts
              key={theme}
              option={option}
              opts={{ renderer: "svg" }}
              style={{ height: "100%", width: "100%" }}
              notMerge
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Total
              </div>
              <div className="text-2xl font-semibold tabular-nums text-foreground">
                {formatNumber(total)}
              </div>
            </div>
          </div>

          {/* Legend rows — full width below the donut. */}
          <div className="w-full space-y-2.5">
            {data
              .slice()
              .sort((a, b) => b.value - a.value)
              .map((entry) => {
                const color = STATUS_COLORS[entry.name] ?? CHART_COLORS.ink600;
                const pct = total > 0 ? entry.value / total : 0;
                return (
                  <div key={entry.name} className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: color }}
                      />
                      <span className="min-w-0 truncate font-medium text-foreground">
                        {STATUS_LABELS[entry.name] ?? entry.name}
                      </span>
                      <span className="ml-auto shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">
                        {formatNumber(entry.value)}{" "}
                        <span className="text-muted-foreground/70">
                          · {formatPercent(pct)}
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max(2, pct * 100)}%`,
                          background: color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
