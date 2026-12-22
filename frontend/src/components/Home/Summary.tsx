import { Calculator, Receipt } from "lucide-react";
import { DEFAULT_CURRENCY } from "@/constants";
import { fetchAnalyticsSummary, fetchUserPreferences } from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import { StatCard } from "@/components/StatCard";
import { formatMoney } from "@/lib/format";

export function Summary() {
  const { data: analytics, isLoading: isLoadingAnalytics } = useQuery({
    queryKey: ["analytics", "analyticsSummary"],
    queryFn: () => fetchAnalyticsSummary(null, null),
  });

  const { data: preferences, isLoading: isLoadingPreferences } = useQuery({
    queryKey: ["preferences"],
    queryFn: fetchUserPreferences,
  });

  const currency = preferences?.data.currency ?? DEFAULT_CURRENCY;
  const loading = isLoadingAnalytics || isLoadingPreferences;

  return (
    <div className="flex flex-wrap gap-4 max-sm:flex-col">
      <StatCard
        icon={Receipt}
        label="Receipts"
        value={
          loading || !analytics ? undefined : analytics.data.total_receipts
        }
      />
      <StatCard
        icon={Calculator}
        label="Avg / receipt"
        value={
          loading || !analytics
            ? undefined
            : formatMoney(analytics.data.average, currency)
        }
      />
    </div>
  );
}
