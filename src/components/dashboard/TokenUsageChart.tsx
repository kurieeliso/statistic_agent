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
import type { TokenStats } from "@/types/stats";

interface Props {
  tokens?: TokenStats;
}

function shortenModel(name: string): string {
  return name.replace(/^[^/]+\//, "");
}

export function TokenUsageChart({ tokens }: Props) {
  const data = toNumberEntries(tokens?.by_model)
    .sort((a, b) => b.value - a.value)
    .map((d) => ({ ...d, label: shortenModel(d.name) }));

  return (
    <ChartCard
      title="Tokens by model"
      description="Total tokens consumed per model"
    >
      {data.length === 0 ? (
        <EmptyChart
          message="No token usage breakdown"
          backendField="tokens.by_model"
          expectedShape='{ "anthropic/claude-sonnet-4-5": 12345 }'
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
              tickFormatter={(v: number) => formatNumber(v)}
              width={56}
            />
            <Tooltip
              cursor={{ fill: "hsl(220 30% 96% / 0.05)" }}
              content={
                <ChartTooltip
                  formatter={(value: number) => `${formatNumber(value)} tokens`}
                />
              }
            />
            <Bar
              dataKey="value"
              fill="url(#grad-info)"
              radius={[10, 10, 4, 4]}
              name="Tokens"
              maxBarSize={64}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
