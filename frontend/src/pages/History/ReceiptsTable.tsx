import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  deleteReceipt,
  fetchReceipts,
  fetchUserPreferences,
} from "@/services/api";
import { Spinner } from "../../components/ui/spinner";
import { format } from "date-fns";
import { Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import { toast } from "react-toastify";
import { queryClient } from "@/main";
import { EditReceiptDialog } from "../../components/Receipt/EditReceipt";
import { ReceiptEmptyState } from "../../components/Receipt/ReceiptEmptyState";
import { ReceiptIcon } from "../../components/Receipt/ReceiptIcon";

export function ReceiptsTable({
  search,
  category,
  date,
}: {
  search: string | null;
  category: string | null;
  date: Date;
}) {
  const {
    data,
    isLoading: isLoadingReceipts,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["receipts", search, category, date],
    queryFn: ({ pageParam }: { pageParam: string | null }) =>
      fetchReceipts(search, category, date, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage?.data.hasNextPage ? lastPage.data.nextCursor : undefined,
  });

  const receipts =
    data?.pages.flatMap((page) => page?.data.receipts ?? []) ?? [];

  const { data: preferences, isLoading: isLoadingPreferences } = useQuery({
    queryFn: fetchUserPreferences,
    queryKey: ["preferences"],
  });

  const mutate = useMutation({
    mutationFn: deleteReceipt,
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: ["receipts"] });
      await refetch();
    },
    onError: (error) => {
      console.error("Failed to delete receipt:", error);
    },
  });

  if (isLoadingReceipts || isLoadingPreferences) {
    return (
      <div className="absolute left-1/2 top-1/2 translate-x-[-50%] translate-y-[-50%]">
        <Spinner className="size-7" />
      </div>
    );
  }

  const handleDelete = async (id: number) => {
    const toastId = toast.loading("Deleting...", {
      autoClose: 500,
      closeOnClick: true,
      draggable: true,
      position: "top-center",
    });
    const result = await mutate.mutateAsync(id);
    if (result.success) {
      toast.update(toastId, {
        render: "Receipt deleted",
        type: "success",
        isLoading: false,
      });
    } else {
      toast.update(toastId, {
        render: "Failed to delete receipt",
        type: "error",
        isLoading: false,
      });
    }
  };

  return (
    <>
      {receipts.length === 0 ? (
        <div className="w-full! flex justify-center items-center">
          <ReceiptEmptyState />
        </div>
      ) : (
        <div className="bg-white rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead className="text-left">Merchant</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="w-5"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receipts.map((receipt) => (
                <TableRow key={receipt.id}>
                  <TableCell className="font-medium text-gray-500">
                    {format(receipt.receipt_date, "MMM dd, yyyy")}
                  </TableCell>
                  <TableCell
                    className="font-medium capitalize"
                    title={receipt.merchant}
                  >
                    {receipt.merchant.slice(0, 20) +
                      (receipt.merchant.length > 20 ? "..." : "")}
                  </TableCell>
                  <TableCell>
                    <ReceiptIcon category={receipt.category} showLabel />
                  </TableCell>
                  <TableCell className="text-right font-medium space-x-0.5">
                    <span>-</span>
                    <span>{preferences?.data.currency}</span>
                    <span>{receipt.amount}</span>
                  </TableCell>
                  <TableCell className="flex items-center justify-end">
                    <EditReceiptDialog
                      id={receipt.id}
                      merchant={receipt.merchant}
                      amount={receipt.amount}
                      date={receipt.receipt_date}
                      category={receipt.category}
                      showLabel={false}
                    />
                    <Button
                      onClick={() => void handleDelete(receipt.id)}
                      variant="ghost"
                      className="cursor-pointer flex flex-col gap-1 justify-center hover:bg-transparent"
                    >
                      <Trash2 className="size-5 text-red-600" />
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
    </>
  );
}
