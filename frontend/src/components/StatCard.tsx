import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number | undefined;
}) {
  return (
    <div className="flex flex-1 flex-col gap-1 rounded-2xl bg-card p-4">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Icon className="size-3.5" />
        <span className="text-xs font-medium uppercase">{label}</span>
      </div>
      {value === undefined ? (
        <Skeleton className="h-7 w-24" />
      ) : (
        <span className="truncate text-xl font-semibold">{value}</span>
      )}
    </div>
  );
}
