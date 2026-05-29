import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import type { SocketStatus } from "@/types/stats";
import { wsUrl } from "@/api/stats";
import { useEndpointStore } from "@/store/endpoint";
import { cn } from "@/lib/utils";

interface Props {
  status: SocketStatus;
}

const meta: Record<
  SocketStatus,
  { label: string; dot: string; variant: "success" | "warning" | "destructive" | "secondary" }
> = {
  connecting: { label: "Connecting", dot: "bg-warning", variant: "warning" },
  connected: { label: "Live", dot: "bg-success", variant: "success" },
  reconnecting: {
    label: "Reconnecting",
    dot: "bg-warning",
    variant: "warning",
  },
  disconnected: {
    label: "Disconnected",
    dot: "bg-destructive",
    variant: "destructive",
  },
};

export function LiveStatusBadge({ status }: Props) {
  const m = meta[status];
  // Subscribe so the visible WS URL refreshes when the user switches backend.
  const endpointVersion = useEndpointStore((s) => s.version);

  // Token-stripped URL for the title tooltip — we still log the full URL
  // (with token) on each connect to the DevTools console.
  const visibleUrl = useMemo(() => {
    try {
      const u = new URL(wsUrl("/ws/stats"));
      u.search = "";
      return u.toString();
    } catch {
      return wsUrl("/ws/stats");
    }
    // endpointVersion is the trigger — re-resolve on each switch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpointVersion]);

  return (
    <Badge
      variant={m.variant}
      className="gap-1.5 px-2 py-1 sm:gap-2 sm:px-3"
      title={`${m.label} · ${visibleUrl}\n\nOpen DevTools → Network → WS to inspect the connection.`}
    >
      <span className="relative flex h-2 w-2">
        {status !== "disconnected" && (
          <span
            className={cn(
              "absolute inline-flex h-full w-full rounded-full opacity-60 animate-pulse-dot",
              m.dot,
            )}
          />
        )}
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", m.dot)} />
      </span>
      {/* Label hidden on very narrow screens — the dot already conveys status. */}
      <span className="hidden text-xs font-semibold tracking-wide sm:inline">
        {m.label}
      </span>
    </Badge>
  );
}
