import { Receipt } from "@/components/Receipt/Receipt";
import { ReceiptEmptyState } from "@/components/Receipt/ReceiptEmptyState";
import { ReceiptErrorState } from "@/components/Receipt/ReceiptErrorState";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { useReceipts } from "@/hooks/useReceipts";
import { cn } from "@/lib/utils";
import { format, isToday, isYesterday } from "date-fns";
import { useMemo } from "react";

export default function Receipts({
  search,
  category,
  date,
  onClearFilters,
}: {
  search: string | null;
  category: string | null;
  date: Date;
  onClearFilters?: () => void;
}) {
  const {
    receipts,
    isLoading,
    isError,
    isFetching,
    isFetchingNextPage,
    refetch,
    fetchNextPage,
    hasNextPage,
  } = useReceipts(search, category, date);

  const groupedReceipts = useMemo(() => {
    return receipts.reduce(
      (acc, receipt) => {
        let label: string;
        if (isToday(receipt.receipt_date)) {
          label = "TODAY";
        } else if (isYesterday(receipt.receipt_date)) {
          label = "YESTERDAY";
        } else {
          label = format(receipt.receipt_date, "MMMM dd, yyyy").toUpperCase();
        }

        (acc[label] ??= []).push(receipt);
        return acc;
      },
      {} as Record<string, typeof receipts>,
    );
  }, [receipts]);

  if (isLoading) {
    return (
      <div className="absolute left-1/2 top-1/2 translate-x-[-50%] translate-y-[-50%]">
        <Spinner className="size-7" />
      </div>
    );
  }

  if (isError) {
    return <ReceiptErrorState onRetry={() => void refetch()} />;
  }

  if (receipts.length === 0) {
    return (
      <ReceiptEmptyState
        filtered={Boolean(search || category)}
        onClear={onClearFilters}
      />
    );
  }

  const isRefreshing = isFetching && !isFetchingNextPage;

  return (
    <div
      className={cn(
        "space-y-8",
        isRefreshing && "opacity-60 transition-opacity",
      )}
    >
      {Object.entries(groupedReceipts).map(([dateLabel, group]) => (
        <section key={dateLabel}>
          <h3 className="text-xs font-semibold text-muted-foreground mb-4 tracking-wider">
            {dateLabel}
          </h3>

          <div>
            {group.map((receipt, index) => (
              <div key={receipt.id}>
                <Receipt
                  receipt={{ ...receipt, date: receipt.receipt_date }}
                  firstOne={index === 0}
                  lastOne={index === group.length - 1}
                />
                {index !== group.length - 1 && <Separator />}
              </div>
            ))}
          </div>
        </section>
      ))}
      <Button
        variant="outline"
        className="block mx-auto mt-4 cursor-pointer"
        onClick={() => void fetchNextPage()}
        disabled={!hasNextPage || isFetchingNextPage}
      >
        {isFetchingNextPage ? "Loading more..." : "Load More"}
      </Button>
    </div>
  );
}
