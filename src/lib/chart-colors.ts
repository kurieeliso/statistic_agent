/**
 * Chart palette — wired to CSS custom properties so it follows the active
 * theme (light = udevs blue family, dark = strict slate) without any JS
 * theme-detection.
 *
 * Values like `hsl(var(--chart-1))` resolve fine when used as SVG `fill` /
 * `stroke` / gradient `stopColor` attributes in modern browsers.
 */
export const CHART_COLORS = {
  primary: "hsl(var(--chart-1))",       // blue / blue-bright
  primaryDark: "hsl(var(--chart-1) / 0.85)",
  primaryLight: "hsl(var(--chart-1) / 0.6)",
  info: "hsl(var(--chart-3))",          // cyan
  success: "hsl(var(--chart-4))",       // green
  warning: "hsl(var(--chart-5))",       // orange
  danger: "hsl(var(--destructive))",
  pink: "hsl(330 80% 60%)",
  teal: "hsl(170 70% 45%)",
  violet: "hsl(var(--chart-2))",        // violet
  ink: "hsl(var(--foreground))",
  ink600: "hsl(var(--muted-foreground))",
  grid: "hsl(var(--border))",
  axis: "hsl(var(--muted-foreground))",
} as const;

export const STATUS_COLORS: Record<string, string> = {
  completed: CHART_COLORS.success,
  processing: CHART_COLORS.primary,
  queued: CHART_COLORS.warning,
  failed: CHART_COLORS.danger,
  cancelled: CHART_COLORS.ink600,
};

export const CATEGORICAL = [
  CHART_COLORS.primary,
  CHART_COLORS.violet,
  CHART_COLORS.info,
  CHART_COLORS.success,
  CHART_COLORS.warning,
  CHART_COLORS.pink,
];
