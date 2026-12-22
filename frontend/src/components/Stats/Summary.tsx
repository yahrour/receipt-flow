import { Calculator, DollarSign, Receipt } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchAnalyticsSummary, fetchUserPreferences } from "@/services/api";
import { DEFAULT_CURRENCY } from "@/constants";
import { StatCard } from "@/components/StatCard";
import { formatMoney } from "@/lib/format";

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
