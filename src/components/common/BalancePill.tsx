import { AlertTriangle, Wallet } from "lucide-react";
import { useBalance } from "@/hooks/useBalance";
import { formatMoney, cn } from "@/lib/utils";

interface Props {
  className?: string;
  threshold?: number;
}

export function BalancePill({ className, threshold = 10 }: Props) {
  const { balance, balanceKnown, spent, isLoading } = useBalance();
  const known = balanceKnown && balance > 0;
  const low = known && balance < threshold;

  return (
    <div
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-full border px-3 py-1 transition-colors",
        low
          ? "border-destructive/40 bg-destructive/5"
          : "border-border bg-card hover:border-primary/40",
        className,
      )}
      title={
        known
          ? `Spent ${formatMoney(spent)}`
          : "Balance unavailable — set provider budget on backend"
      }
    >
      <span
        className={cn(
          "flex h-7 w-7 items-center justify-center rounded-full",
          low ? "bg-destructive/15 text-destructive" : "bg-primary-soft text-primary",
        )}
      >
        {low ? (
          <AlertTriangle className="h-3.5 w-3.5" />
        ) : (
          <Wallet className="h-3.5 w-3.5" />
        )}
      </span>
      <div className="leading-tight">
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Balance
        </div>
        <div
          className={cn(
            "text-sm font-semibold tabular-nums",
            low
              ? "text-destructive"
              : known
                ? "text-foreground"
                : "text-muted-foreground",
          )}
        >
          {isLoading ? "—" : known ? formatMoney(balance) : "—"}
        </div>
      </div>
    </div>
  );
}
