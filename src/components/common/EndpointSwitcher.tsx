import { getApiUrl } from "@/lib/endpoint";

/**
 * Read-only "Connected to" pill shown at the bottom of the sidebar. The
 * project no longer supports switching between multiple backends — there's
 * a single fixed endpoint configured via `.env`.
 */
export function EndpointSwitcher() {
  const api = getApiUrl();
  return (
    <div className="rounded-lg border border-border bg-background p-3">
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Connected to
      </div>
      <div className="mt-1 break-all font-mono text-[11px] leading-snug text-foreground/85">
        {api.replace(/^https?:\/\//, "")}
      </div>
    </div>
  );
}
