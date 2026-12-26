import { receiptSchema } from "@/schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import type { Message, ReceiptCategory } from "@/types";
import { DEFAULT_CURRENCY } from "@/constants";
import type { ReceiptFormValues, ReceiptSchema } from "./types";
import { queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import { fetchUserPreferences, saveReceipt } from "@/services/api";
import { ReceiptFields } from "@/components/Receipt/ReceiptFields";
import { FormMessage } from "@/components/FormMessage";

type Props = {
  merchant?: string;
  amount?: number;
  date?: Date;
  category?: ReceiptCategory;
  extracted?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
};

export default function Form({
  merchant,
  amount,
  date,
  category,
  extracted = false,
  onDirtyChange,
}: Props) {
  const { data: preferences } = useQuery({
    queryKey: ["preferences"],
    queryFn: fetchUserPreferences,
  });
  const currency = preferences?.data.currency ?? DEFAULT_CURRENCY;

  const form = useForm<ReceiptFormValues, unknown, ReceiptSchema>({
    resolver: zodResolver(receiptSchema),
    defaultValues: {
      merchant: merchant || "",
      amount: typeof amount === "number" ? String(amount) : amount,
      date: date || new Date(),
      category: category || "OTHER",
      currency: currency || DEFAULT_CURRENCY,
    },
  });

  const [message, setMessage] = useState<Message | null>(null);

  const navigate = useNavigate();

  const { isDirty } = form.formState;
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const mutation = useMutation({
    mutationFn: saveReceipt,
    onSuccess: async () => {
      form.reset();
      await queryClient.invalidateQueries({ queryKey: ["receipts"] });
      void navigate("/");
    },
    onError: (error: Error) => {
      setMessage({
        success: false,
        message: error.message || "Failed to save receipt",
      });
    },
  });

  const onSubmit = (data: ReceiptSchema) => {
    setMessage(null);
    mutation.mutate({
      merchant: data.merchant,
      amount: data.amount,
      category: data.category,
      currency,
      date: format(data.date, "yyyy-MM-dd"),
    });
  };

  return (
    <form
      // eslint-disable-next-line @typescript-eslint/no-misused-promises
      onSubmit={form.handleSubmit(onSubmit)}
      className="w-full flex flex-col gap-4"
    >
      {extracted && (
        <div
          role="note"
          className="flex items-center gap-2 rounded-xl border border-orange-100/50 bg-orange-100/50 px-3 py-2"
        >
          <CircleAlert
            size={18}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-orange-300"
          />

          <div className="space-y-0.5">
            <p className="text-sm">Review before saving</p>
            <p className="text-sm text-muted-foreground">
              Review the extracted details and edit if needed.
            </p>
          </div>
        </div>
      )}
      <ReceiptFields form={form} currency={currency} />
      <FormMessage message={message} />
      <Button
        type="submit"
        className="w-full py-5 cursor-pointer "
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? <Spinner /> : "Confirm & Save"}
      </Button>
    </form>
  );
}
