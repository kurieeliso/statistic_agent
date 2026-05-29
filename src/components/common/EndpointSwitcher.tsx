import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Check,
  ChevronDown,
  Cloud,
  Pencil,
  Server,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import {
  ENDPOINT_PRESETS,
  clearEndpoint,
  deriveWsFromApi,
  getActiveEndpoint,
  setEndpoint,
  type EndpointPreset,
} from "@/lib/endpoint";
import { useEndpointStore } from "@/store/endpoint";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PRESET_ICONS: Record<string, LucideIcon> = {
  tunnel: Zap,
  prod: Cloud,
  local: Server,
};

/* ====================================================================== */
/*  Shared body                                                            */
/* ====================================================================== */

/**
 * The actual preset list + custom URL form. Stateless w.r.t. open/close —
 * the wrapper (desktop dropdown or mobile bottom-sheet) owns visibility.
 */
function EndpointMenuBody({ onClose }: { onClose: () => void }) {
  // Re-render on every switch so the checkmark moves to the new preset.
  useEndpointStore((s) => s.version);
  const active = getActiveEndpoint();

  const [customOpen, setCustomOpen] = useState(false);
  const [customApi, setCustomApi] = useState("");
  const [customWs, setCustomWs] = useState("");

  const onPick = (preset: EndpointPreset) => {
    if (active.presetId !== preset.id) {
      setEndpoint(preset.api, preset.ws, preset.id);
    }
    onClose();
  };

  const onApplyCustom = () => {
    const api = customApi.trim();
    if (!api) return;
    const ws = customWs.trim() || deriveWsFromApi(api);
    if (!ws) return;
    setEndpoint(api, ws);
    setCustomOpen(false);
    onClose();
  };

  return (
    <div className="p-1.5">
      <div className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Switch backend
      </div>
      {ENDPOINT_PRESETS.map((preset) => {
        const Icon = PRESET_ICONS[preset.id] ?? Sparkles;
        const isActive = active.presetId === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onPick(preset)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors",
              isActive
                ? "bg-primary-soft text-primary"
                : "text-foreground/85 hover:bg-muted hover:text-foreground",
            )}
          >
            <div
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-md",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[13px] font-semibold">{preset.label}</div>
              <div className="truncate font-mono text-[10.5px] text-muted-foreground">
                {preset.api.replace(/^https?:\/\//, "")}
              </div>
            </div>
            {isActive ? <Check className="h-4 w-4 text-success" /> : null}
          </button>
        );
      })}

      <div className="my-1.5 h-px bg-border" />

      <button
        type="button"
        onClick={() => setCustomOpen((v) => !v)}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors",
          customOpen
            ? "bg-muted text-foreground"
            : "text-foreground/85 hover:bg-muted hover:text-foreground",
        )}
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <Pencil className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[13px] font-semibold">Custom URL…</div>
          <div className="text-[10.5px] text-muted-foreground">
            Point at any other backend
          </div>
        </div>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-muted-foreground transition-transform",
            customOpen && "rotate-180",
          )}
        />
      </button>

      {customOpen ? (
        <div className="space-y-2 p-2">
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              API base URL
            </label>
            <Input
              autoFocus
              placeholder="http://127.0.0.1:8000"
              value={customApi}
              onChange={(e) => setCustomApi(e.target.value)}
              onBlur={() => {
                if (!customWs.trim()) {
                  setCustomWs(deriveWsFromApi(customApi.trim()));
                }
              }}
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              WS URL <span className="font-normal normal-case">(auto)</span>
            </label>
            <Input
              placeholder="ws://127.0.0.1:8000/ws/stats"
              value={customWs}
              onChange={(e) => setCustomWs(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="flex-1"
              disabled={!customApi.trim()}
              onClick={onApplyCustom}
            >
              Connect
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setCustomApi("");
                setCustomWs("");
                setCustomOpen(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {active.custom ? (
        <>
          <div className="my-1.5 h-px bg-border" />
          <button
            type="button"
            onClick={() => {
              clearEndpoint();
              onClose();
            }}
            className="w-full rounded-md px-2.5 py-2 text-left text-[12px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Reset to default
          </button>
        </>
      ) : null}
    </div>
  );
}

/* ====================================================================== */
/*  Desktop: sidebar-anchored drop-up                                       */
/* ====================================================================== */

export function EndpointSwitcher() {
  // Subscribe so the trigger card reflects the active preset after switching.
  useEndpointStore((s) => s.version);
  const active = getActiveEndpoint();

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [open]);

  const activeLabel =
    ENDPOINT_PRESETS.find((p) => p.id === active.presetId)?.label ?? "Custom";
  const ActiveIcon: LucideIcon =
    (active.presetId ? PRESET_ICONS[active.presetId] : undefined) ?? Sparkles;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group w-full rounded-lg border border-border bg-background p-3 text-left transition-colors hover:bg-muted/50"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Connected to
          </div>
          <div className="flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground/80">
            <ActiveIcon className="h-3 w-3" />
            {activeLabel}
          </div>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1 truncate font-mono text-[11px] leading-snug text-foreground/85">
            {active.api.replace(/^https?:\/\//, "")}
          </div>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
          />
        </div>
      </button>

      {open ? (
        <div className="absolute bottom-full left-0 right-0 z-50 mb-2 overflow-hidden rounded-lg border border-border bg-popover shadow-md">
          <EndpointMenuBody onClose={() => setOpen(false)} />
        </div>
      ) : null}
    </div>
  );
}

/* ====================================================================== */
/*  Mobile: header trigger + bottom sheet                                   */
/* ====================================================================== */

/**
 * Trigger for the mobile header. Tap → full-screen modal with large preset
 * cards. We deliberately avoid the bottom-sheet pattern because nested
 * scroll + iOS Safari + sticky headers were eating the preset list. A simple
 * `inset-0` modal is bulletproof: header on top, body fills the rest with a
 * single overflow container.
 */
export function MobileEndpointTrigger() {
  useEndpointStore((s) => s.version);
  const active = getActiveEndpoint();
  const [open, setOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customApi, setCustomApi] = useState("");
  const [customWs, setCustomWs] = useState("");

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const ActiveIcon: LucideIcon =
    (active.presetId ? PRESET_ICONS[active.presetId] : undefined) ?? Sparkles;

  const close = () => {
    setOpen(false);
    setCustomOpen(false);
  };

  const onPick = (preset: EndpointPreset) => {
    if (active.presetId !== preset.id) {
      setEndpoint(preset.api, preset.ws, preset.id);
    }
    close();
  };

  const onApplyCustom = () => {
    const api = customApi.trim();
    if (!api) return;
    const ws = customWs.trim() || deriveWsFromApi(api);
    if (!ws) return;
    setEndpoint(api, ws);
    setCustomApi("");
    setCustomWs("");
    close();
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        title={`Backend: ${active.api}`}
        aria-label="Switch backend"
        className="relative"
      >
        <ActiveIcon className="h-4 w-4" />
        <span className="absolute right-0.5 top-0.5 inline-block h-1.5 w-1.5 rounded-full bg-success" />
      </Button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col bg-background lg:hidden"
        >
          {/* Header */}
          <div className="shrink-0 border-b border-border bg-background">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="text-[16px] font-semibold text-foreground">
                  Switch backend
                </div>
                <div className="truncate font-mono text-[11px] text-muted-foreground">
                  current · {active.api.replace(/^https?:\/\//, "")}
                </div>
              </div>
              <button
                type="button"
                onClick={close}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Scrollable body — guaranteed full remaining height */}
          <div
            className="flex-1 overflow-y-auto px-4 py-4"
            style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 16px)" }}
          >
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Presets
            </div>

            <div className="mt-2 space-y-2">
              {ENDPOINT_PRESETS.map((preset) => {
                const Icon = PRESET_ICONS[preset.id] ?? Sparkles;
                const isActive = active.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onPick(preset)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors active:scale-[0.99]",
                      isActive
                        ? "border-primary/40 bg-primary-soft text-primary"
                        : "border-border bg-card text-foreground hover:bg-muted/50",
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-semibold leading-tight">
                        {preset.label}
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                        {preset.api.replace(/^https?:\/\//, "")}
                      </div>
                    </div>
                    {isActive ? (
                      <Check className="h-5 w-5 shrink-0 text-success" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Other
            </div>
            <div className="mt-2 space-y-2">
              <button
                type="button"
                onClick={() => setCustomOpen((v) => !v)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                  customOpen
                    ? "border-border bg-muted/50"
                    : "border-border bg-card hover:bg-muted/40",
                )}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Pencil className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-semibold leading-tight text-foreground">
                    Custom URL…
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    Point at any other backend
                  </div>
                </div>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                    customOpen && "rotate-180",
                  )}
                />
              </button>

              {customOpen ? (
                <div className="space-y-3 rounded-xl border border-border bg-card p-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      API base URL
                    </label>
                    <Input
                      autoFocus
                      placeholder="http://127.0.0.1:8000"
                      value={customApi}
                      onChange={(e) => setCustomApi(e.target.value)}
                      onBlur={() => {
                        if (!customWs.trim()) {
                          setCustomWs(deriveWsFromApi(customApi.trim()));
                        }
                      }}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      WS URL{" "}
                      <span className="font-normal normal-case">(auto)</span>
                    </label>
                    <Input
                      placeholder="ws://127.0.0.1:8000/ws/stats"
                      value={customWs}
                      onChange={(e) => setCustomWs(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      disabled={!customApi.trim()}
                      onClick={onApplyCustom}
                    >
                      Connect
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setCustomApi("");
                        setCustomWs("");
                        setCustomOpen(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : null}

              {active.custom ? (
                <button
                  type="button"
                  onClick={() => {
                    clearEndpoint();
                    close();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] text-muted-foreground hover:text-foreground"
                >
                  Reset to default
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
