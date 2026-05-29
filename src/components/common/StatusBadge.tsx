import {
  CheckCircle2,
  CircleDashed,
  Loader2,
  PauseCircle,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { TaskStatus } from "@/types/task";
import { cn } from "@/lib/utils";

interface Props {
  status?: TaskStatus;
  className?: string;
}

const META: Record<
  string,
  {
    label: string;
    icon: typeof CheckCircle2;
    variant: "success" | "destructive" | "warning" | "default" | "secondary";
    iconClassName?: string;
  }
> = {
  completed: { label: "Completed", icon: CheckCircle2, variant: "success" },
  processing: {
    label: "Processing",
    icon: Loader2,
    variant: "default",
    iconClassName: "animate-spin",
  },
  queued: { label: "Queued", icon: CircleDashed, variant: "warning" },
  failed: { label: "Failed", icon: XCircle, variant: "destructive" },
  cancelled: { label: "Cancelled", icon: PauseCircle, variant: "secondary" },
};

export function StatusBadge({ status, className }: Props) {
  const key = (status ?? "").toLowerCase();
  const m = META[key] ?? {
    label: status ?? "Unknown",
    icon: CircleDashed,
    variant: "secondary" as const,
  };
  const Icon = m.icon;
  return (
    <Badge variant={m.variant} className={cn("gap-1.5", className)}>
      <Icon className={cn("h-3 w-3", m.iconClassName)} />
      {m.label}
    </Badge>
  );
}
