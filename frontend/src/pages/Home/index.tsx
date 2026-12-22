import AuthRequired from "@/components/AuthRequired";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { DEFAULT_CURRENCY } from "@/constants";
import { authClient } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { fetchAnalyticsSummary, fetchUserPreferences } from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Summary } from "@/components/Home/Summary";
import { Receipts } from "@/components/Home/Receipts";

export function Home() {
  const { data: session, isLoading } = useQuery({
    queryKey: ["session"],
    queryFn: () => authClient.getSession(),
  });

  const { data: analytics, isLoading: isLoadingAnalytics } = useQuery({
    queryKey: ["analytics", "analyticsSummary"],
    queryFn: () => fetchAnalyticsSummary(null, null),
  });

  const { data: preferences, isLoading: isLoadingPreferences } = useQuery({
    queryKey: ["preferences"],
    queryFn: fetchUserPreferences,
  });

  const now = new Date();

  if (isLoading) {
    return (
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <Spinner className="size-7" />
      </div>
    );
  }
  if (!session?.data?.user) {
    return <AuthRequired />;
  }

  const currency = preferences?.data.currency ?? DEFAULT_CURRENCY;

  return (
    <div className="space-y-8 mx-auto">
      <h1 className="font-heading text-3xl font-medium">Feed</h1>
      <div className="flex flex-col items-center justify-center gap-1 text-center">
        <span className="text-sm text-muted-foreground">
          Total spent · {format(now, "MMMM yyyy")}
        </span>
        <div className="text-5xl font-bold tabular-nums">
          {isLoadingPreferences || isLoadingAnalytics ? (
            <Skeleton className="h-14 w-48" />
          ) : analytics ? (
            <span>{formatMoney(analytics.data.total_amount, currency)}</span>
          ) : null}
        </div>
      </div>
      <Summary />
      <Receipts />
    </div>
  );
}
