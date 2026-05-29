import { Users } from "lucide-react";
import { ChartCard, EmptyChart } from "./ChartCard";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatMoney, formatNumber } from "@/lib/utils";
import type { UserStats } from "@/types/stats";

interface Props {
  users?: UserStats[];
}

function pickString(...values: unknown[]): string {
  for (const v of values) {
    if (typeof v === "string" && v.trim().length > 0) return v;
  }
  return "—";
}

function pickNumber(...values: unknown[]): number {
  for (const v of values) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return 0;
}

export function UserActivityTable({ users }: Props) {
  const rows = (users ?? []).slice(0, 20);

  return (
    <ChartCard
      title="User activity"
      description="Most active users in the selected period"
      action={
        <Badge variant="secondary" className="gap-1.5">
          <Users className="h-3 w-3" />
          {rows.length} users
        </Badge>
      }
      className="xl:col-span-2"
    >
      {rows.length === 0 ? (
        <EmptyChart message="No user activity yet" />
      ) : (
        <div className="rounded-md border border-border/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead className="text-right">Tasks</TableHead>
                <TableHead className="text-right">Completed</TableHead>
                <TableHead className="text-right">Failed</TableHead>
                <TableHead className="text-right">Tokens</TableHead>
                <TableHead className="text-right">Spent</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((u, i) => {
                const id = pickString(u.user_id, u.id, u.email, u.name);
                const tasks = pickNumber(u.tasks, u.tasks_total);
                const completed = pickNumber(u.completed);
                const failed = pickNumber(u.failed);
                const tokens = pickNumber(u.tokens);
                const spent = pickNumber(u.spent);
                return (
                  <TableRow key={`${id}-${i}`}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <Avatar name={id} />
                        <div className="min-w-0">
                          <div className="truncate">{id}</div>
                          {u.email && typeof u.email === "string" && u.email !== id ? (
                            <div className="truncate text-xs text-muted-foreground">
                              {u.email}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(tasks)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-success">
                      {formatNumber(completed)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-destructive">
                      {formatNumber(failed)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(tokens)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(spent)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </ChartCard>
  );
}

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/[\s_@-]+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
      {initials || "?"}
    </div>
  );
}
