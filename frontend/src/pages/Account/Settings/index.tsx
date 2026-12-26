import { Link } from "react-router";
import { ChevronLeft } from "lucide-react";
import { FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CURRENCIES } from "@/constants";
import { queryClient } from "@/lib/queryClient";
import { fetchUserPreferences, updatePreferences } from "@/services/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

export default function Settings() {
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["preferences"],
    queryFn: fetchUserPreferences,
  });

  const mutation = useMutation({
    mutationFn: updatePreferences,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["preferences"] });
    },
    onError: () => {
      setError("Failed to update, please try again");
    },
  });

  const handleUpdateCurrency = async (currency: string) => {
    if (currency) {
      await mutation.mutateAsync(currency);
    }
  };

  return (
    <div className="space-y-8 mx-auto">
      <div className="space-y-2">
        <Link
          to="/account"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          Account
        </Link>
        <h1 className="font-heading text-3xl font-medium">Settings</h1>
      </div>
      <div className="space-y-2">
        <span className="block text-sm font-medium text-muted-foreground">
          CURRENCY
        </span>
        <div className="bg-card space-y-2 rounded-2xl p-6">
          <FieldLabel htmlFor="currency">Display Currency</FieldLabel>
          {isLoading ? (
            <Skeleton className="h-9 w-full" />
          ) : (
            <Select
              items={CURRENCIES}
              id="currency"
              onValueChange={(currency) =>
                void handleUpdateCurrency(currency as string)
              }
              value={data?.data.currency}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Currencies</SelectLabel>
                  {CURRENCIES.map((currency) => (
                    <SelectItem key={currency.value} value={currency.value}>
                      {currency.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}
          <p className="text-xs text-muted-foreground">
            Used to format amounts across the app.
          </p>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </div>
    </div>
  );
}
