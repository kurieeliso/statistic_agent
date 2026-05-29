import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard, EmptyChart } from "./ChartCard";
import { ChartTooltip } from "./ChartTooltip";
import { CHART_GRADIENTS } from "./ChartDefs";
import { formatNumber } from "@/lib/utils";
import { CHART_COLORS } from "@/lib/chart-colors";
import type { TimelinePoint } from "@/types/stats";

interface Props {
  timeline?: TimelinePoint[];
}

function formatTick(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
    }
    return value;
  }
  return String(value);
}

function numericField(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export function TimelineChart({ timeline }: Props) {
  const rawData = (timeline ?? [])
    .map((point) => {
      const ts =
        (typeof point.timestamp === "string" && point.timestamp) ||
        (typeof point.date === "string" && point.date) ||
        (typeof point.time === "string" && point.time) ||
        "";
      return {
        label: ts,
        tasks: numericField(point.tasks),
        completed: numericField(point.completed),
        failed: numericField(point.failed),
      };
    })
    .filter((p) => p.label || p.tasks > 0 || p.completed > 0 || p.failed > 0);

  // A single-point area renders as an invisible 0-width shape — duplicate the
  // sample so it draws as a small horizontal segment.
  const data =
    rawData.length === 1
      ? [{ ...rawData[0], label: "" }, rawData[0]]
      : rawData;

  return (
    <ChartCard
      title="Activity timeline"
      description="Task volume over the selected period"
      className="xl:col-span-2"
      action={<ChartLegend />}
    >
      {data.length === 0 ? (
        <EmptyChart
          message="No timeline data"
          backendField="timeline[]"
          expectedShape="[{ timestamp, tasks, completed, failed }]"
        />
      ) : (
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart
            data={data}
            margin={{ top: 12, right: 16, left: 0, bottom: 0 }}
          >
            <defs>{CHART_GRADIENTS}</defs>
            <CartesianGrid
              strokeDasharray="2 6"
              vertical={false}
              stroke={CHART_COLORS.grid}
            />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={false}
              tickFormatter={formatTick}
              dy={6}
            />
            <YAxis
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => formatNumber(v)}
              width={44}
            />
            <Tooltip
              cursor={{
                stroke: CHART_COLORS.primary,
                strokeWidth: 1,
                strokeDasharray: "3 3",
                strokeOpacity: 0.6,
              }}
              content={
                <ChartTooltip
                  formatter={(value: number) => formatNumber(value)}
                />
              }
            />
            <Area
              type="monotone"
              dataKey="tasks"
              name="Tasks"
              stroke={CHART_COLORS.primary}
              strokeWidth={2.5}
              fill="url(#area-primary)"
              activeDot={{
                r: 5,
                stroke: CHART_COLORS.primary,
                strokeWidth: 2,
                fill: "hsl(var(--card))",
              }}
            />
            <Area
              type="monotone"
              dataKey="completed"
              name="Completed"
              stroke={CHART_COLORS.success}
              strokeWidth={2}
              fill="url(#area-success)"
              activeDot={{
                r: 4,
                stroke: CHART_COLORS.success,
                strokeWidth: 2,
                fill: "hsl(var(--card))",
              }}
            />
            <Area
              type="monotone"
              dataKey="failed"
              name="Failed"
              stroke={CHART_COLORS.danger}
              strokeWidth={2}
              fill="url(#area-danger)"
              activeDot={{
                r: 4,
                stroke: CHART_COLORS.danger,
                strokeWidth: 2,
                fill: "hsl(var(--card))",
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

function ChartLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
      <LegendDot color={CHART_COLORS.primary} label="Tasks" />
      <LegendDot color={CHART_COLORS.success} label="Completed" />
      <LegendDot color={CHART_COLORS.danger} label="Failed" />
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{ background: color }}
      />
      {label}
    </span>
  );
}
