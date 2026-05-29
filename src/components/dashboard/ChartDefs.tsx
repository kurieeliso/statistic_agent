import { CHART_COLORS } from "@/lib/chart-colors";

/**
 * Gradient definitions shared by every chart.
 *
 * Inline inside a Recharts `<defs>` element:
 *
 *   <BarChart>
 *     <defs>{CHART_GRADIENTS}</defs>
 *     <Bar fill="url(#grad-primary)" />
 *   </BarChart>
 *
 * Available IDs:
 *   #grad-primary    primary color, vertical
 *   #grad-info       info (cyan), vertical
 *   #grad-success    success (green), vertical
 *   #grad-warning    warning (orange), vertical
 *   #grad-danger     destructive (rose), vertical
 *   #grad-primary-h  primary, horizontal (for vertical bar layout)
 *   #area-primary    area fill, vertical alpha-fade
 *   #area-info
 *   #area-success
 *   #area-danger
 */
export const CHART_GRADIENTS = (
  <>
    <linearGradient id="grad-primary" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={1} />
      <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0.5} />
    </linearGradient>
    <linearGradient id="grad-info" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={CHART_COLORS.info} stopOpacity={1} />
      <stop offset="100%" stopColor={CHART_COLORS.info} stopOpacity={0.5} />
    </linearGradient>
    <linearGradient id="grad-success" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={CHART_COLORS.success} stopOpacity={1} />
      <stop offset="100%" stopColor={CHART_COLORS.success} stopOpacity={0.5} />
    </linearGradient>
    <linearGradient id="grad-warning" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={CHART_COLORS.warning} stopOpacity={1} />
      <stop offset="100%" stopColor={CHART_COLORS.warning} stopOpacity={0.5} />
    </linearGradient>
    <linearGradient id="grad-danger" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={CHART_COLORS.danger} stopOpacity={1} />
      <stop offset="100%" stopColor={CHART_COLORS.danger} stopOpacity={0.5} />
    </linearGradient>

    <linearGradient id="grad-primary-h" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.7} />
      <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={1} />
    </linearGradient>

    <linearGradient id="area-primary" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.35} />
      <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
    </linearGradient>
    <linearGradient id="area-info" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={CHART_COLORS.info} stopOpacity={0.3} />
      <stop offset="100%" stopColor={CHART_COLORS.info} stopOpacity={0} />
    </linearGradient>
    <linearGradient id="area-success" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={CHART_COLORS.success} stopOpacity={0.3} />
      <stop offset="100%" stopColor={CHART_COLORS.success} stopOpacity={0} />
    </linearGradient>
    <linearGradient id="area-danger" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={CHART_COLORS.danger} stopOpacity={0.3} />
      <stop offset="100%" stopColor={CHART_COLORS.danger} stopOpacity={0} />
    </linearGradient>
  </>
);
