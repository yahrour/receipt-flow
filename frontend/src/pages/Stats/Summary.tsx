import { Calculator, DollarSign, Receipt, type LucideIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchAnalyticsSummary, fetchUserPreferences } from "@/services/api";
import { DEFAULT_CURRENCY } from "@/constants";
import { Skeleton } from "@/components/ui/skeleton";

function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function Summary({ date }: { date: Date }) {
  const month = date.getMonth() + 1;
  const year = date.getFullYear();

  const { data: analytics, isLoading } = useQuery({
    queryKey: ["analytics", "analyticsSummary", month, year],
    queryFn: () => fetchAnalyticsSummary(month, year),
  });
  const { data: preferences } = useQuery({
    queryKey: ["preferences"],
    queryFn: fetchUserPreferences,
  });

  const currency = preferences?.data.currency ?? DEFAULT_CURRENCY;

  return (
    <div className="flex flex-wrap gap-4 max-sm:flex-col">
      <StatCard
        icon={DollarSign}
        label="Total spent"
        value={
          isLoading || !analytics
            ? undefined
            : formatMoney(analytics.data.total_amount, currency)
        }
      />
      <StatCard
        icon={Receipt}
        label="Receipts"
        value={
          isLoading || !analytics ? undefined : analytics.data.total_receipts
        }
      />
      <StatCard
        icon={Calculator}
        label="Average"
        value={
          isLoading || !analytics
            ? undefined
            : formatMoney(analytics.data.average, currency)
        }
      />
    </div>
  );
}

function StatCard({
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
