import { useEffect, useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useManualBalance } from "@/store/manualBalance";
import { formatMoney, cn } from "@/lib/utils";

/**
 * Inline editor for the manual balance override. Displays either:
 *
 *   • a "Set balance" button (when no override is set), or
 *   • the current override with edit/clear actions.
 *
 * On save, the value is persisted to localStorage via `useManualBalance`
 * and the rest of the UI picks it up immediately.
 */
export function ManualBalanceEditor({ className }: { className?: string }) {
  const value = useManualBalance((s) => s.value);
  const setValue = useManualBalance((s) => s.setValue);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string>(
    value != null ? String(value) : "",
  );

  useEffect(() => {
    if (!editing) setDraft(value != null ? String(value) : "");
  }, [value, editing]);

  const startEdit = () => {
    setDraft(value != null ? String(value) : "");
    setEditing(true);
  };

  const save = () => {
    const trimmed = draft.replace(",", ".").trim();
    if (trimmed === "") {
      setValue(null);
      setEditing(false);
      return;
    }
    const n = parseFloat(trimmed);
    if (Number.isFinite(n) && n >= 0) {
      setValue(n);
      setEditing(false);
    }
  };

  const cancel = () => {
    setDraft(value != null ? String(value) : "");
    setEditing(false);
  };

  const clear = () => {
    setValue(null);
    setEditing(false);
  };

  if (editing) {
    return (
      <div
        className={cn(
          "flex items-center gap-1.5 rounded-lg border border-border bg-background p-1.5",
          className,
        )}
      >
        <span className="pl-1 text-[12px] font-semibold text-muted-foreground">
          $
        </span>
        <Input
          autoFocus
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") cancel();
          }}
          placeholder="10.00"
          className="h-7 w-24 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-0"
        />
        <button
          onClick={save}
          title="Save"
          aria-label="Save balance"
          className="flex h-7 w-7 items-center justify-center rounded-md text-success transition-colors hover:bg-success/10"
        >
          <Check className="h-4 w-4" />
        </button>
        <button
          onClick={cancel}
          title="Cancel"
          aria-label="Cancel"
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (value == null) {
    return (
      <button
        type="button"
        onClick={startEdit}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border border-dashed border-border bg-background px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground",
          className,
        )}
      >
        <Pencil className="h-3 w-3" />
        Set balance manually
      </button>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-1 text-[11px]",
        className,
      )}
    >
      <span className="px-1 text-muted-foreground">manual</span>
      <span className="font-semibold tabular-nums text-foreground">
        {formatMoney(value)}
      </span>
      <button
        type="button"
        onClick={startEdit}
        title="Edit balance"
        aria-label="Edit balance"
        className="ml-1 flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Pencil className="h-3 w-3" />
      </button>
      <button
        type="button"
        onClick={clear}
        title="Clear manual balance"
        aria-label="Clear manual balance"
        className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}
