import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard, EmptyChart } from "./ChartCard";
import { ChartTooltip } from "./ChartTooltip";
import { CHART_GRADIENTS } from "./ChartDefs";
import { formatNumber, toNumberEntries } from "@/lib/utils";
import { CHART_COLORS } from "@/lib/chart-colors";
import type { TaskStats } from "@/types/stats";

interface Props {
  tasks?: TaskStats;
}

export function ProjectStatsChart({ tasks }: Props) {
  const data = toNumberEntries(tasks?.by_project)
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  return (
    <ChartCard
      title="Tasks by project"
      description="Top 10 projects by task volume"
    >
      {data.length === 0 ? (
        <EmptyChart
          message="No project breakdown"
          backendField="tasks.by_project"
          expectedShape="{ project_id: count }"
        />
      ) : (
        <ResponsiveContainer
          width="100%"
          height={Math.max(260, data.length * 38)}
        >
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 4, right: 24, left: 0, bottom: 0 }}
            barCategoryGap={8}
          >
            <defs>{CHART_GRADIENTS}</defs>
            <CartesianGrid
              strokeDasharray="2 6"
              horizontal={false}
              stroke={CHART_COLORS.grid}
            />
            <XAxis
              type="number"
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => formatNumber(v)}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={170}
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "hsl(220 30% 96% / 0.05)" }}
              content={
                <ChartTooltip
                  formatter={(value: number) => `${formatNumber(value)} tasks`}
                />
              }
            />
            <Bar
              dataKey="value"
              fill="url(#grad-primary-h)"
              radius={[0, 10, 10, 0]}
              name="Tasks"
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
