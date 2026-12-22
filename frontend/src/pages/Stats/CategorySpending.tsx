import { fetchUserCategorySpending } from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import { Pie, PieChart } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReceiptCategory } from "@/types";

const CATEGORY_COLORS: Record<ReceiptCategory, string> = {
  GROCERY: "#22c55e",
  RESTAURANT: "#f97316",
  TRANSPORT: "#3b82f6",
  ENTERTAINMENT: "#a855f7",
  HEALTH: "#ef4444",
  SHOPPING: "#ec4899",
  UTILITY: "#eab308",
  TRAVEL: "#06b6d4",
  OTHER: "#94a3b8",
};

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

export function CategorySpending({
  month,
  year,
}: {
  month: number | null;
  year: number | null;
}) {
  const { data: spending, isLoading } = useQuery({
    queryKey: ["categorySpending", month, year],
    queryFn: () => fetchUserCategorySpending(month, year),
  });

  const chartData =
    spending?.data?.map((item) => ({
      category: item.category,
      total: item.total,
      fill: `var(--color-${item.category})`,
    })) ?? [];

  const chartConfig = Object.fromEntries(
    chartData.map((item) => [
      item.category,
      {
        label: titleCase(item.category),
        color: CATEGORY_COLORS[item.category],
      },
    ]),
  ) satisfies ChartConfig;

  const total = chartData.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="rounded-2xl bg-card p-4">
      <span className="mb-4 block font-medium">Spending by Category</span>
      <div>
        {isLoading ? (
          <Skeleton className="h-50 w-full" />
        ) : !spending?.data?.length ? (
          <p className="text-sm text-muted-foreground">
            No spending data for this month.
          </p>
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            <ChartContainer
              config={chartConfig}
              className="h-50 w-50 shrink-0 [&>svg]:overflow-visible"
            >
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={3}
                />
                <ChartTooltip
                  content={<ChartTooltipContent nameKey="category" />}
                />
              </PieChart>
            </ChartContainer>

            <ul className="flex w-full flex-col gap-2">
              {chartData.map((item) => {
                const percentage = total > 0 ? (item.total / total) * 100 : 0;
                return (
                  <li
                    key={item.category}
                    className="flex items-center gap-2 text-sm sm:max-w-37.5"
                  >
                    <span className="text-muted-foreground">
                      {titleCase(item.category)}
                    </span>
                    <span className="ml-auto font-medium">
                      {percentage > 0 && percentage < 1
                        ? "<1%"
                        : `${Math.round(percentage)}%`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
