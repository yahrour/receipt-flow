import { Link } from "react-router";
import { Receipt } from "@/components/Receipt/Receipt";
import { ReceiptEmptyState } from "@/components/Receipt/ReceiptEmptyState";
import { ReceiptErrorState } from "@/components/Receipt/ReceiptErrorState";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchReceipts } from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import { groupReceiptsByDay } from "@/lib/receipts";
import { useMemo } from "react";

export function Receipts() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryFn: () => fetchReceipts(null, null, new Date()),
    queryKey: ["receipts"],
  });

  const receipts = useMemo(() => data?.data.receipts ?? [], [data]);

  const groups = useMemo(() => groupReceiptsByDay(receipts), [receipts]);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-16 rounded-xl" />
        ))}
      </div>
    );
  }

  if (isError) {
    return <ReceiptErrorState onRetry={() => void refetch()} />;
  }

  if (receipts.length === 0) {
    return <ReceiptEmptyState />;
  }

  return (
    <div className="space-y-8">
      {groups.map(({ label, receipts: group }) => (
        <section key={label}>
          <h3 className="text-xs font-semibold text-muted-foreground mb-4 tracking-wider">
            {label}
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
      <Link
        to="/history"
        className="block text-center text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        See all receipts
      </Link>
    </div>
  );
}
