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
import { formatMoney, toNumberEntries } from "@/lib/utils";
import { CHART_COLORS } from "@/lib/chart-colors";
import type { FinancialStats } from "@/types/stats";

interface Props {
  financial?: FinancialStats;
}

function shortenModel(name: string): string {
  // anthropic/claude-sonnet-4-5  →  claude-sonnet-4-5
  return name.replace(/^[^/]+\//, "");
}

export function FinancialChart({ financial }: Props) {
  const data = toNumberEntries(financial?.by_model)
    .sort((a, b) => b.value - a.value)
    .map((d) => ({ ...d, label: shortenModel(d.name) }));

  return (
    <ChartCard
      title="Cost by model"
      description="Spend per model in USD"
    >
      {data.length === 0 ? (
        <EmptyChart
          message="No cost breakdown"
          backendField="financial.by_model"
          expectedShape='{ "anthropic/claude-sonnet-4-5": 1.23 }'
        />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={data}
            margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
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
              dy={6}
            />
            <YAxis
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => formatMoney(v)}
              width={64}
            />
            <Tooltip
              cursor={{ fill: "hsl(220 30% 96% / 0.05)" }}
              content={
                <ChartTooltip
                  formatter={(value: number) => formatMoney(value)}
                />
              }
            />
            <Bar
              dataKey="value"
              fill="url(#grad-primary)"
              radius={[10, 10, 4, 4]}
              name="Spent"
              maxBarSize={64}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
