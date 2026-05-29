import type { ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LiveStatusBadge } from "@/components/dashboard/LiveStatusBadge";
import { BalancePill } from "@/components/common/BalancePill";
import { MobileEndpointTrigger } from "@/components/common/EndpointSwitcher";
import { MobileTabBar, Sidebar } from "./Sidebar";
import { useStatsSocket } from "@/hooks/useStatsSocket";
import { useGlobalTasksLiveFeed } from "@/hooks/useTasks";
import { useAuth } from "@/store/auth";
import { useTheme } from "@/store/theme";
import { useEndpointStore } from "@/store/endpoint";
import { isSoundEnabled, playPreview, setSoundEnabled } from "@/lib/sounds";

interface Props {
  children: ReactNode;
}

export function AppShell({ children }: Props) {
  const { status, lastMessageAt } = useStatsSocket({
    enabled: true,
    filters: {},
  });
  useGlobalTasksLiveFeed();
  const queryClient = useQueryClient();

  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const toggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playPreview();
  };

  const theme = useTheme((s) => s.theme);
  const toggleTheme = useTheme((s) => s.toggle);

  const lastUpdatedLabel = useMemo(() => {
    if (!lastMessageAt) return null;
    const seconds = Math.max(0, Math.round((Date.now() - lastMessageAt) / 1000));
    if (seconds < 60) return `${seconds}s ago`;
    return `${Math.round(seconds / 60)}m ago`;
  }, [lastMessageAt]);

  const refetchAll = () =>
    queryClient.invalidateQueries({ predicate: () => true });

  // ------------------------------------------------------------------
  // Soft endpoint switch.
  //
  // Order matters here — otherwise the UI freezes for a beat:
  //   1. Flip `switching = true` synchronously so the badge paints first.
  //   2. Cancel any in-flight requests against the OLD URL — otherwise
  //      they're queued behind the new ones and pile up.
  //   3. Drop cached pages of inactive queries (no refetch) — keeps the
  //      cache from growing and avoids a refetch storm.
  //   4. Schedule the active-query invalidation on the next animation
  //      frame, well after React has committed the "Switching" paint.
  // The WS hooks themselves re-subscribe to `endpointVersion` and
  // reconnect on their own — we don't touch them from here.
  // ------------------------------------------------------------------
  const endpointVersion = useEndpointStore((s) => s.version);
  const initialVersionRef = useRef(endpointVersion);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    if (endpointVersion === initialVersionRef.current) return;

    setSwitching(true);
    queryClient.cancelQueries();
    queryClient.removeQueries({ type: "inactive" });

    const raf = requestAnimationFrame(() => {
      queryClient.invalidateQueries({ refetchType: "active" });
    });
    const t = setTimeout(() => setSwitching(false), 1200);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [endpointVersion, queryClient]);

  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();
  const onLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex h-full w-full">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-background/95 px-3 backdrop-blur-sm md:h-16 md:gap-3 md:px-6">
          {/* Mobile brand — kept tight on one line. */}
          <div className="flex min-w-0 items-center gap-2 text-[14px] font-semibold lg:hidden">
            <span className="truncate">Maintenance</span>
          </div>
          <div className="ml-auto flex items-center gap-1 md:gap-2">
            {switching ? (
              <Badge variant="secondary" className="gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span className="hidden sm:inline">Switching backend…</span>
                <span className="sm:hidden">Switch…</span>
              </Badge>
            ) : null}
            <BalancePill className="hidden sm:inline-flex" />
            <LiveStatusBadge status={status} />
            {lastUpdatedLabel ? (
              <Badge variant="secondary" className="hidden gap-1.5 md:inline-flex">
                <Activity className="h-3 w-3" />
                {lastUpdatedLabel}
              </Badge>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSound}
              title={soundOn ? "Mute task sounds" : "Enable task sounds"}
              aria-label={soundOn ? "Mute task sounds" : "Enable task sounds"}
            >
              {soundOn ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
            {/* Mobile-only — desktop has the switcher in the sidebar. */}
            <div className="lg:hidden">
              <MobileEndpointTrigger />
            </div>
            {/* Icon-only refresh on mobile (no text); button with text on md+. */}
            <Button
              variant="outline"
              size="icon"
              onClick={refetchAll}
              title="Refresh"
              aria-label="Refresh"
              className="md:hidden"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={refetchAll}
              className="hidden md:inline-flex"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onLogout}
              title="Sign out"
              className="lg:hidden"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-background scrollbar-thin">
          <div className="mx-auto w-full max-w-[1600px] px-4 py-6 md:px-6">
            {children}
          </div>
        </main>

        <MobileTabBar />
      </div>
    </div>
  );
}
