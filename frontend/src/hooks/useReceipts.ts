import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { fetchReceipts } from "@/services/api";

/**
 * Infinite, keyset-paginated receipts for the given filters. Keeps the previous
 * page(s) on screen while a new filter/search is loading, so typing never
 * flashes the whole list away.
 */
export function useReceipts(
  search: string | null,
  category: string | null,
  date: Date,
) {
  const query = useInfiniteQuery({
    queryKey: ["receipts", search, category, date],
    queryFn: ({ pageParam }: { pageParam: string | null }) =>
      fetchReceipts(search, category, date, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage.data.hasNextPage ? lastPage.data.nextCursor : undefined,
    placeholderData: keepPreviousData,
  });

  const receipts =
    query.data?.pages.flatMap((page) => page.data.receipts) ?? [];

  return {
    receipts,
    isLoading: query.isLoading,
    isError: query.isError,
    isFetching: query.isFetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: query.hasNextPage,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
  };
}
