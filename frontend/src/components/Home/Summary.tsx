import { Calculator, Receipt } from "lucide-react";
import { DEFAULT_CURRENCY } from "@/constants";
import { fetchAnalyticsSummary, fetchUserPreferences } from "@/services/api";
import { useQueries } from "@tanstack/react-query";
import { StatCard } from "@/components/StatCard";
import { formatMoney } from "@/lib/format";

export function Summary() {
  const [analyticsQuery, preferencesQuery] = useQueries({
    queries: [
      {
        queryKey: ["analytics", "analyticsSummary"],
        queryFn: () => fetchAnalyticsSummary(null, null),
      },
      {
        queryKey: ["preferences"],
        queryFn: fetchUserPreferences,
      },
    ],
  });

  const analytics = analyticsQuery.data;
  const currency = preferencesQuery.data?.data.currency ?? DEFAULT_CURRENCY;
  const isLoading = analyticsQuery.isLoading || preferencesQuery.isLoading;

  return (
    <div className="flex flex-wrap gap-4 max-sm:flex-col">
      <StatCard
        icon={Receipt}
        label="Receipts"
        value={
          isLoading || !analytics ? undefined : analytics.data.total_receipts
        }
      />
      <StatCard
        icon={Calculator}
        label="Avg / receipt"
        value={
          isLoading || !analytics
            ? undefined
            : formatMoney(analytics.data.average, currency)
        }
      />
    </div>
  );
}
