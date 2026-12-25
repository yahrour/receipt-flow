import { useEffect } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { ErrorFallback } from "./ErrorFallback";

export function RootError() {
  const error = useRouteError();

  useEffect(() => {
    console.error("Route error:", error);
  }, [error]);

  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <ErrorFallback
      title={notFound ? "Page not found" : "Something went wrong"}
      message={
        notFound
          ? "We couldn't find the page you were looking for."
          : "An unexpected error occurred while loading this page."
      }
    />
  );
}
