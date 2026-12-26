import { receiptSchema } from "@/schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import type { Message, ReceiptCategory, ReceiptPayload } from "@/types";
import { DEFAULT_CURRENCY } from "@/constants";
import { queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import type {
  ReceiptFormValues,
  ReceiptSchema,
} from "@/components/AddReceipt/types";
import { ReceiptFields } from "./ReceiptFields";
import { FormMessage } from "@/components/FormMessage";
import { fetchUserPreferences, updateReceipt } from "@/services/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";

export function EditReceiptDialog({
  id,
  merchant,
  amount,
  date,
  category,
  close,
  showLabel = true,
  open,
  onOpenChange,
  showTrigger = true,
}: {
  id: number;
  merchant: string;
  amount: number;
  date: Date;
  category: ReceiptCategory;
  close?: () => void;
  showLabel?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showTrigger?: boolean;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const setIsOpen = (next: boolean) => {
    if (isControlled) {
      onOpenChange?.(next);
    } else {
      setInternalOpen(next);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {showTrigger && (
        <DialogTrigger
          onClick={() => {
            close?.();
          }}
          className="w-16 h-full rounded-none m-0 cursor-pointer flex flex-col gap-1 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <Pencil className="size-5 text-muted-foreground" />
          {showLabel && (
            <span className="text-xs tracking-wider text-muted-foreground">
              Edit
            </span>
          )}
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Receipt</DialogTitle>
        </DialogHeader>
        <Form
          id={id}
          merchant={merchant}
          amount={amount}
          category={category}
          date={date}
          setIsOpen={setIsOpen}
        />
      </DialogContent>
    </Dialog>
  );
}

type Props = {
  merchant?: string;
  amount?: number;
  date?: Date;
  category?: ReceiptCategory;
  id?: number;
  setIsOpen: (open: boolean) => void;
};

function Form({ merchant, amount, date, category, id, setIsOpen }: Props) {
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
      date: date ? new Date(date) : new Date(),
      category: category || "OTHER",
      currency,
    },
  });

  const [message, setMessage] = useState<Message | null>(null);

  const navigate = useNavigate();

  const mutation = useMutation({
    mutationFn: (payload: Partial<ReceiptPayload>) =>
      updateReceipt(id ?? 0, payload),
    onSuccess: async () => {
      setIsOpen(false);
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

    // Send only the fields the user actually changed
    const dirtyFields = form.formState.dirtyFields;
    const changed = Object.fromEntries(
      Object.keys(dirtyFields).map((key) => [
        key,
        data[key as keyof ReceiptSchema],
      ]),
    ) as Partial<ReceiptSchema>;

    const { date: changedDate, ...rest } = changed;

    mutation.mutate({
      ...rest,
      ...(changedDate ? { date: format(changedDate, "yyyy-MM-dd") } : {}),
    });
  };

  return (
    <form
      // eslint-disable-next-line @typescript-eslint/no-misused-promises
      onSubmit={form.handleSubmit(onSubmit)}
      className="w-full flex flex-col gap-4"
    >
      <ReceiptFields form={form} currency={currency} />
      <FormMessage message={message} />
      <Button
        type="submit"
        className="w-full py-5 cursor-pointer "
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? <Spinner /> : "Save"}
      </Button>
    </form>
  );
}
