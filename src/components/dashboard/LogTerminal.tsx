import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine,
  CheckCircle2,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatMoney, formatNumber } from "@/lib/utils";
import type {
  AgentDoneData,
  LogEntry,
  LogTokens,
  ModelRequestData,
  ModelResponseData,
  ToolCallData,
  ToolResultData,
  ToolResultPayload,
} from "@/types/log";

interface Props {
  entries: LogEntry[];
  emptyMessage?: string;
}

const LEVEL_TEXT: Record<LogEntry["level"], string> = {
  debug: "text-white/55",
  info: "text-white/90",
  warn: "text-warning",
  error: "text-destructive",
};

const TYPE_BADGE: Record<string, string> = {
  model_request: "bg-primary/20 text-primary",
  model_response: "bg-info/20 text-info",
  tool_call: "bg-warning/20 text-warning",
  tool_result: "bg-success/20 text-success",
  agent_done: "bg-emerald-400/20 text-emerald-300",
  git_action: "bg-white/10 text-white/70",
  error: "bg-destructive/20 text-destructive",
};

const EXPANDABLE_TYPES = new Set([
  "model_response",
  "tool_call",
  "tool_result",
  "agent_done",
]);

export function LogTerminal({
  entries,
  emptyMessage = "Waiting for log entries…",
}: Props) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  useEffect(() => {
    if (!autoScroll) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [entries, autoScroll]);

  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-[hsl(222_47%_9%)] text-[hsl(217_25%_85%)] shadow-inner">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 text-[11px] uppercase tracking-[0.12em] text-white/60">
        <div className="inline-flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-[hsl(0_72%_55%)]" />
          <span className="inline-flex h-2 w-2 rounded-full bg-[hsl(38_95%_56%)]" />
          <span className="inline-flex h-2 w-2 rounded-full bg-[hsl(142_70%_50%)]" />
          <span className="ml-2 font-mono normal-case tracking-normal text-white/70">
            live log stream
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAutoScroll((v) => !v)}
            className="h-7 gap-1.5 text-[11px] text-white/70 hover:bg-white/10 hover:text-white"
          >
            {autoScroll ? (
              <>
                <Pause className="h-3 w-3" />
                Pause autoscroll
              </>
            ) : (
              <>
                <Play className="h-3 w-3" />
                Resume autoscroll
              </>
            )}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const el = scrollRef.current;
              if (el) el.scrollTop = el.scrollHeight;
              setAutoScroll(true);
            }}
            className="h-7 gap-1.5 text-[11px] text-white/70 hover:bg-white/10 hover:text-white"
          >
            <ArrowDownToLine className="h-3 w-3" />
            Bottom
          </Button>
        </div>
      </div>
      <div
        ref={scrollRef}
        className="max-h-[640px] min-h-[280px] overflow-y-auto px-3 py-3 font-mono text-[12px] leading-relaxed"
      >
        {entries.length === 0 ? (
          <div className="text-white/40">{emptyMessage}</div>
        ) : (
          entries.map((entry) => <LogLine key={entry.id} entry={entry} />)
        )}
      </div>
    </div>
  );
}

function LogLine({ entry }: { entry: LogEntry }) {
  const time = formatTime(entry.timestamp);
  const badge = TYPE_BADGE[entry.type] ?? "bg-white/10 text-white/70";
  const expandable = EXPANDABLE_TYPES.has(entry.type) && hasDetails(entry);
  const [open, setOpen] = useState(false);

  // agent_done is the "final" event — auto-open and render as a panel.
  const isAgentDone = entry.type === "agent_done";

  return (
    <div className={cn("group", isAgentDone && "my-2")}>
      <button
        type="button"
        onClick={() => expandable && setOpen((v) => !v)}
        className={cn(
          "flex w-full items-start gap-2 rounded py-0.5 text-left",
          expandable ? "cursor-pointer hover:bg-white/[0.05]" : "cursor-default",
        )}
      >
        {expandable ? (
          <ChevronRight
            className={cn(
              "mt-0.5 h-3 w-3 shrink-0 text-white/50 transition-transform",
              open && "rotate-90",
            )}
          />
        ) : (
          <span className="mt-0.5 inline-block h-3 w-3 shrink-0" />
        )}
        <span className="shrink-0 select-none text-white/40">{time}</span>
        <span
          className={cn(
            "shrink-0 rounded px-1.5 text-[10px] uppercase tracking-wide",
            badge,
          )}
        >
          {entry.type.replace(/_/g, " ")}
        </span>
        {entry.stage ? (
          <span className="shrink-0 rounded bg-white/5 px-1.5 text-[10px] uppercase tracking-wide text-white/60">
            {entry.stage}
          </span>
        ) : null}
        {entry.iteration !== undefined && entry.iteration !== "" ? (
          <span className="shrink-0 text-white/40">#{entry.iteration}</span>
        ) : null}
        <span className={cn("min-w-0 break-words", LEVEL_TEXT[entry.level])}>
          {entry.message}
        </span>
        <InlineMeta entry={entry} />
      </button>

      {expandable && (open || isAgentDone) ? (
        <div className="ml-5 mt-1 mb-2 border-l border-white/10 pl-3">
          <EntryDetails entry={entry} />
        </div>
      ) : null}
    </div>
  );
}

/** Tiny right-aligned metadata chips shown inline next to message. */
function InlineMeta({ entry }: { entry: LogEntry }) {
  const data = entry.data as Record<string, unknown> | undefined;
  if (!data) return null;
  const chips: string[] = [];

  if (entry.type === "model_response") {
    const d = data as ModelResponseData;
    if (typeof d.duration_ms === "number") chips.push(fmtDuration(d.duration_ms));
    if (typeof d.cost === "number") chips.push(formatMoney(d.cost));
    if (d.stop_reason) chips.push(d.stop_reason);
  } else if (entry.type === "tool_result") {
    const d = data as ToolResultData;
    if (typeof d.duration_ms === "number") chips.push(fmtDuration(d.duration_ms));
    const ec = d.result?.exit_code;
    if (typeof ec === "number") chips.push(`exit ${ec}`);
  } else if (entry.type === "agent_done") {
    const d = data as AgentDoneData;
    if (typeof d.iterations === "number") chips.push(`${d.iterations} iter`);
    if (typeof d.cost === "number") chips.push(formatMoney(d.cost));
  }

  if (chips.length === 0) return null;
  return (
    <span className="ml-auto flex shrink-0 items-center gap-1.5 text-[10px] text-white/45">
      {chips.map((c, i) => (
        <span
          key={i}
          className="rounded bg-white/5 px-1.5 py-[1px] tabular-nums"
        >
          {c}
        </span>
      ))}
    </span>
  );
}

function hasDetails(entry: LogEntry): boolean {
  const data = entry.data as Record<string, unknown> | undefined;
  if (!data) return false;
  switch (entry.type) {
    case "model_response": {
      const d = data as ModelResponseData;
      return Boolean(
        d.text ||
          (d.tool_uses && d.tool_uses.length > 0) ||
          d.tokens ||
          d.stop_reason,
      );
    }
    case "tool_call": {
      const d = data as ToolCallData;
      return Boolean(d.args && Object.keys(d.args).length > 0);
    }
    case "tool_result": {
      const d = data as ToolResultData;
      return Boolean(d.result || d.args);
    }
    case "agent_done":
      return true;
    default:
      return false;
  }
}

function EntryDetails({ entry }: { entry: LogEntry }) {
  switch (entry.type) {
    case "model_response":
      return <ModelResponseDetails data={entry.data as ModelResponseData} />;
    case "tool_call":
      return <ToolCallDetails data={entry.data as ToolCallData} />;
    case "tool_result":
      return <ToolResultDetails data={entry.data as ToolResultData} />;
    case "agent_done":
      return <AgentDoneDetails data={entry.data as AgentDoneData} />;
    case "model_request":
      return <ModelRequestDetails data={entry.data as ModelRequestData} />;
    default:
      return <RawJson value={entry.data} />;
  }
}

// ---------- Per-type detail panels ----------

function ModelRequestDetails({ data }: { data?: ModelRequestData }) {
  if (!data) return null;
  return (
    <div className="space-y-1 py-1 text-[11px] text-white/70">
      <KV k="model" v={data.model} />
      <KV k="messages" v={data.messages_count} />
      <KV k="max_tokens" v={data.max_tokens} />
    </div>
  );
}

function ModelResponseDetails({ data }: { data?: ModelResponseData }) {
  if (!data) return null;
  return (
    <div className="space-y-2 py-1">
      {data.text ? (
        <Section label="assistant said">
          <pre className="whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed text-white/85">
            {data.text}
          </pre>
        </Section>
      ) : null}
      {data.tool_uses && data.tool_uses.length > 0 ? (
        <Section label="plans to call">
          <div className="flex flex-wrap gap-1">
            {data.tool_uses.map((t, i) => (
              <span
                key={i}
                className="rounded bg-warning/20 px-1.5 py-[1px] text-[10px] text-warning"
              >
                {t}
              </span>
            ))}
          </div>
        </Section>
      ) : null}
      <TokensRow tokens={data.tokens} stopReason={data.stop_reason} cost={data.cost} />
    </div>
  );
}

function ToolCallDetails({ data }: { data?: ToolCallData }) {
  if (!data) return null;
  return (
    <div className="py-1">
      <Section label={`args${data.tool ? ` · ${data.tool}` : ""}`}>
        <RawJson value={data.args} />
      </Section>
    </div>
  );
}

function ToolResultDetails({ data }: { data?: ToolResultData }) {
  if (!data) return null;
  const r = data.result;
  return (
    <div className="space-y-2 py-1">
      {data.args ? (
        <Section label="args">
          <RawJson value={data.args} />
        </Section>
      ) : null}
      {r ? <ToolResultBody kind={r.kind} payload={r} ok={data.ok} /> : null}
    </div>
  );
}

function ToolResultBody({
  kind,
  payload,
  ok,
}: {
  kind?: string;
  payload: ToolResultPayload;
  ok?: boolean;
}) {
  switch (kind) {
    case "bash":
      return (
        <Section
          label={
            <span className="inline-flex items-center gap-2">
              <span>bash output</span>
              {typeof payload.exit_code === "number" ? (
                <span
                  className={cn(
                    "rounded px-1.5 py-[1px] text-[10px]",
                    payload.exit_code === 0
                      ? "bg-success/20 text-success"
                      : "bg-destructive/20 text-destructive",
                  )}
                >
                  exit {payload.exit_code}
                </span>
              ) : null}
            </span>
          }
        >
          {payload.stdout ? (
            <TerminalBlock label="stdout" text={payload.stdout} />
          ) : null}
          {payload.stderr ? (
            <TerminalBlock label="stderr" text={payload.stderr} tone="error" />
          ) : null}
          {!payload.stdout && !payload.stderr && payload.text ? (
            <TerminalBlock label="output" text={payload.text} />
          ) : null}
        </Section>
      );
    case "file":
      return (
        <Section
          label={
            <span className="inline-flex items-center gap-2">
              <span>file contents</span>
              {payload.truncated ? (
                <span className="rounded bg-warning/20 px-1.5 py-[1px] text-[10px] text-warning">
                  truncated
                </span>
              ) : null}
            </span>
          }
        >
          <TerminalBlock label="text" text={payload.text ?? ""} />
        </Section>
      );
    case "grep":
      return (
        <Section
          label={
            <span className="inline-flex items-center gap-2">
              <span>grep matches</span>
              {typeof payload.line_count === "number" ? (
                <span className="rounded bg-white/10 px-1.5 py-[1px] text-[10px] text-white/70">
                  {payload.line_count} lines
                </span>
              ) : null}
              {payload.truncated ? (
                <span className="rounded bg-warning/20 px-1.5 py-[1px] text-[10px] text-warning">
                  truncated
                </span>
              ) : null}
            </span>
          }
        >
          <TerminalBlock label="matches" text={payload.text ?? ""} />
        </Section>
      );
    case "list_dir":
      return (
        <Section
          label={
            <span className="inline-flex items-center gap-2">
              <span>directory</span>
              {typeof payload.line_count === "number" ? (
                <span className="rounded bg-white/10 px-1.5 py-[1px] text-[10px] text-white/70">
                  {payload.line_count} entries
                </span>
              ) : null}
              {payload.truncated ? (
                <span className="rounded bg-warning/20 px-1.5 py-[1px] text-[10px] text-warning">
                  truncated
                </span>
              ) : null}
            </span>
          }
        >
          <TerminalBlock label="listing" text={payload.text ?? ""} />
        </Section>
      );
    case "write_file":
      return (
        <Section
          label={
            <span className="inline-flex items-center gap-2">
              <span>write result</span>
              {ok === false ? (
                <span className="rounded bg-destructive/20 px-1.5 py-[1px] text-[10px] text-destructive">
                  failed
                </span>
              ) : (
                <span className="rounded bg-success/20 px-1.5 py-[1px] text-[10px] text-success">
                  ok
                </span>
              )}
            </span>
          }
        >
          <TerminalBlock label="text" text={payload.text ?? ""} />
        </Section>
      );
    default:
      return (
        <Section label={`result${kind ? ` (${kind})` : ""}`}>
          {payload.text ? (
            <TerminalBlock label="text" text={payload.text} />
          ) : (
            <RawJson value={payload} />
          )}
        </Section>
      );
  }
}

function AgentDoneDetails({ data }: { data?: AgentDoneData }) {
  if (!data) return null;
  return (
    <div className="my-1 rounded-md border border-emerald-400/30 bg-emerald-400/[0.06] p-3">
      <div className="mb-2 flex items-center gap-2 text-emerald-300">
        <Sparkles className="h-4 w-4" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">
          Agent finished
        </span>
      </div>
      {data.summary ? (
        <pre className="mb-2 whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed text-white/85">
          {data.summary}
        </pre>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {data.model ? (
          <span className="rounded bg-white/10 px-1.5 py-[1px] text-white/80">
            {data.model}
          </span>
        ) : null}
        {typeof data.iterations === "number" ? (
          <span className="rounded bg-white/10 px-1.5 py-[1px] text-white/80">
            {data.iterations} iterations
          </span>
        ) : null}
        {typeof data.cost === "number" ? (
          <span className="rounded bg-emerald-400/20 px-1.5 py-[1px] tabular-nums text-emerald-300">
            {formatMoney(data.cost)}
          </span>
        ) : null}
        {data.tokens ? <TokensInline tokens={data.tokens} /> : null}
      </div>
    </div>
  );
}

// ---------- Atoms ----------

function Section({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="text-[10px] uppercase tracking-[0.12em] text-white/45">
        {label}
      </div>
      <div>{children}</div>
    </div>
  );
}

function TerminalBlock({
  label,
  text,
  tone = "default",
}: {
  label?: string;
  text: string;
  tone?: "default" | "error";
}) {
  return (
    <div
      className={cn(
        "max-h-72 overflow-auto rounded border border-white/10 bg-black/40 px-2 py-1.5",
        tone === "error" && "border-destructive/40",
      )}
    >
      {label ? (
        <div className="mb-1 text-[10px] uppercase tracking-wide text-white/40">
          {label}
        </div>
      ) : null}
      <pre className="whitespace-pre-wrap break-words font-mono text-[11.5px] leading-relaxed text-white/85">
        {text}
      </pre>
    </div>
  );
}

function RawJson({ value }: { value: unknown }) {
  const pretty = useMemo(() => {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }, [value]);
  return (
    <pre className="max-h-56 overflow-auto rounded border border-white/10 bg-black/40 px-2 py-1.5 font-mono text-[11.5px] leading-relaxed text-white/80">
      {pretty}
    </pre>
  );
}

function TokensRow({
  tokens,
  stopReason,
  cost,
}: {
  tokens?: LogTokens;
  stopReason?: string;
  cost?: number;
}) {
  if (!tokens && !stopReason && cost == null) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/65">
      {stopReason ? (
        <span className="inline-flex items-center gap-1">
          {stopReason === "end_turn" ? (
            <CheckCircle2 className="h-3 w-3 text-success" />
          ) : stopReason === "tool_use" ? (
            <span className="rounded bg-warning/20 px-1 py-[1px] text-[10px] text-warning">
              tool_use
            </span>
          ) : (
            <span className="rounded bg-white/10 px-1 py-[1px] text-[10px]">
              {stopReason}
            </span>
          )}
        </span>
      ) : null}
      {tokens ? <TokensInline tokens={tokens} /> : null}
      {typeof cost === "number" ? (
        <span className="rounded bg-white/10 px-1.5 py-[1px] tabular-nums text-white/80">
          {formatMoney(cost)}
        </span>
      ) : null}
    </div>
  );
}

function TokensInline({ tokens }: { tokens: LogTokens }) {
  const parts: string[] = [];
  if (typeof tokens.input === "number") parts.push(`in ${formatNumber(tokens.input)}`);
  if (typeof tokens.output === "number")
    parts.push(`out ${formatNumber(tokens.output)}`);
  if (typeof tokens.create === "number" && tokens.create > 0)
    parts.push(`cache+ ${formatNumber(tokens.create)}`);
  if (typeof tokens.read === "number" && tokens.read > 0)
    parts.push(`cache↺ ${formatNumber(tokens.read)}`);
  if (parts.length === 0) return null;
  return (
    <span className="inline-flex items-center gap-1 tabular-nums text-white/70">
      {parts.map((p, i) => (
        <span key={i} className="rounded bg-white/10 px-1.5 py-[1px] text-[10px]">
          {p}
        </span>
      ))}
    </span>
  );
}

function KV({ k, v }: { k: string; v: unknown }) {
  if (v == null || v === "") return null;
  return (
    <div className="flex gap-2">
      <span className="w-24 shrink-0 text-white/40">{k}</span>
      <span className="text-white/85">{String(v)}</span>
    </div>
  );
}

function fmtDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)}s`;
}

function formatTime(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

