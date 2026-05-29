import type { ReactNode } from "react";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ChartCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  description,
  children,
  action,
  className,
}: ChartCardProps) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle>{title}</CardTitle>
          {description ? (
            <p className="text-xs text-muted-foreground normal-case tracking-normal">
              {description}
            </p>
          ) : null}
        </div>
        {action}
      </CardHeader>
      <CardContent className="flex-1">{children}</CardContent>
    </Card>
  );
}

interface EmptyChartProps {
  message?: string;
  backendField?: string;
  expectedShape?: string;
}

export function EmptyChart({
  message,
  backendField,
  expectedShape,
}: EmptyChartProps) {
  return (
    <div className="flex h-[260px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 px-4 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <BarChart3 className="h-5 w-5" />
      </div>
      <div>
        <p className="text-sm font-medium text-foreground/85">
          {message ?? "No data yet"}
        </p>
        {backendField ? (
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Waiting for{" "}
            <code className="font-mono text-foreground/70">{backendField}</code>
            {expectedShape ? (
              <>
                {" · "}
                <code className="font-mono text-foreground/70">{expectedShape}</code>
              </>
            ) : null}
          </p>
        ) : (
          <p className="mt-1 text-[11px] text-muted-foreground">
            Data appears once tasks have been processed.
          </p>
        )}
      </div>
    </div>
  );
}
