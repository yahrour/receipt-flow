import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { fetchUserPreferences } from "@/services/api";
import { Spinner } from "../../components/ui/spinner";
import { format } from "date-fns";
import { Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import { EditReceiptDialog } from "../../components/Receipt/EditReceipt";
import { ReceiptEmptyState } from "../../components/Receipt/ReceiptEmptyState";
import { ReceiptErrorState } from "../../components/Receipt/ReceiptErrorState";
import { ReceiptIcon } from "../../components/Receipt/ReceiptIcon";
import { useReceipts } from "@/hooks/useReceipts";
import { useDeleteReceipt } from "@/hooks/useDeleteReceipt";
import { formatCategory, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DEFAULT_CURRENCY } from "@/constants";
import type { Receipt } from "@/types";

export function ReceiptsTable({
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
    isLoading: isLoadingReceipts,
    isError,
    isFetching,
    isFetchingNextPage,
    refetch,
    fetchNextPage,
    hasNextPage,
  } = useReceipts(search, category, date);

  const { data: preferences, isLoading: isLoadingPreferences } = useQuery({
    queryFn: fetchUserPreferences,
    queryKey: ["preferences"],
  });
  const currency = preferences?.data.currency ?? DEFAULT_CURRENCY;
  const { remove } = useDeleteReceipt();

  const [editing, setEditing] = useState<Receipt | null>(null);

  if (isLoadingReceipts || isLoadingPreferences) {
    return (
      <div className="absolute left-1/2 top-1/2 translate-x-[-50%] translate-y-[-50%]">
        <Spinner className="size-7" />
      </div>
    );
  }

  if (isError) {
    return <ReceiptErrorState onRetry={() => void refetch()} />;
  }

  const isRefreshing = isFetching && !isFetchingNextPage;

  return (
    <>
      {receipts.length === 0 ? (
        <div className="flex w-full justify-center items-center">
          <ReceiptEmptyState
            filtered={Boolean(search || category)}
            onClear={onClearFilters}
          />
        </div>
      ) : (
        <div
          className={cn(
            "bg-card rounded-lg border overflow-hidden",
            isRefreshing && "opacity-60 transition-opacity",
          )}
        >
          <Table>
            <TableHeader className="[&_th]:text-muted-foreground">
              <TableRow>
                <TableHead className="w-[110px]">Date</TableHead>
                <TableHead className="text-left">Merchant</TableHead>
                <TableHead className="w-[150px]">Category</TableHead>
                <TableHead className="w-[120px] text-right">Amount</TableHead>
                <TableHead className="w-[96px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receipts.map((receipt) => (
                <TableRow
                  key={receipt.id}
                  className="cursor-pointer"
                  onClick={() => setEditing(receipt)}
                >
                  <TableCell className="font-medium text-muted-foreground tabular-nums">
                    {format(receipt.receipt_date, "MMM d")}
                  </TableCell>
                  <TableCell className="max-w-[180px]">
                    <button
                      type="button"
                      title={receipt.merchant}
                      onClick={(event) => {
                        event.stopPropagation();
                        setEditing(receipt);
                      }}
                      className="block max-w-full cursor-pointer truncate rounded-sm text-left font-medium capitalize hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                    >
                      {receipt.merchant}
                    </button>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <ReceiptIcon category={receipt.category} />
                      <span className="text-sm text-muted-foreground">
                        {formatCategory(receipt.category)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatMoney(receipt.amount, currency)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      aria-label={`Delete receipt from ${receipt.merchant}`}
                      variant="ghost"
                      className="cursor-pointer text-muted-foreground hover:text-destructive"
                      onClick={(event) => {
                        event.stopPropagation();
                        void remove(receipt.id);
                      }}
                    >
                      <Trash2 className="size-5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {receipts.length > 0 && (
        <Button
          variant="outline"
          className="block mx-auto mt-4 cursor-pointer"
          onClick={() => void fetchNextPage()}
          disabled={!hasNextPage || isFetchingNextPage}
        >
          {isFetchingNextPage ? "Loading more..." : "Load More"}
        </Button>
      )}

      <EditReceiptDialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        showTrigger={false}
        id={editing?.id ?? 0}
        merchant={editing?.merchant ?? ""}
        amount={editing?.amount ?? 0}
        date={editing?.receipt_date ?? new Date()}
        category={editing?.category ?? "OTHER"}
      />
    </>
  );
}
