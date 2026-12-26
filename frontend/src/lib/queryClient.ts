import { ApiError } from "@/services/api";
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof ApiError) {
          // Timeout or rate limit -> retry
          if (error.status === 408 || error.status === 429)
            return failureCount < 3;
          // Other client errors -> don't retry
          if (error.status < 500) return false;
        }
        // Server and network errors -> retry
        return failureCount < 3;
      },
      refetchOnReconnect: "always",
    },
  },
});
