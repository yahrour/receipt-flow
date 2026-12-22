import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { authClient } from "@/lib/auth";
import { Spinner } from "@/components/ui/spinner";
import AuthRequired from "@/components/AuthRequired";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { ActionBar } from "@/components/History/ActionBar";
import { ReceiptsTable } from "@/components/History/ReceiptsTable";
import Receipts from "@/components/History/Receipts";

export function History() {
  const { data: session, isLoading } = useQuery({
    queryKey: ["session"],
    queryFn: () => authClient.getSession(),
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [date, setDate] = useState<Date>(new Date());

  const isDesktop = useMediaQuery("(min-width: 640px)");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim() || null);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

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

  const clearFilters = () => {
    setSearchInput("");
    setSearch(null);
    setCategory(null);
  };

  return (
    <div className="space-y-8 mx-auto">
      <h1 className="font-heading text-3xl font-medium">History</h1>
      <ActionBar
        searchValue={searchInput}
        onSearchValueChange={setSearchInput}
        category={category}
        setCategory={setCategory}
        date={date}
        setDate={setDate}
      />
      {isDesktop ? (
        <ReceiptsTable
          date={date}
          search={search}
          category={category}
          onClearFilters={clearFilters}
        />
      ) : (
        <Receipts
          date={date}
          search={search}
          category={category}
          onClearFilters={clearFilters}
        />
      )}
    </div>
  );
}
