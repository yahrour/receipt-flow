import { receiptSchema } from "@/schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Store } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import type z from "zod";
import { Field, FieldError, FieldGroup, FieldLabel } from "../ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../ui/input-group";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { env } from "@/config/env";
import { useNavigate } from "react-router";
import type { ApiResponse, Message } from "@/types";
import { DEFAULT_CURRENCY, RECEIPT_CATEGORIES } from "@/constants";
import { queryClient } from "@/main";
import { format } from "date-fns";
import type { ReceiptSchema } from "../../pages/Add/types";
import { DatePicker } from "../../pages/Add/DatePicker";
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
}: {
  id: number;
  merchant: string;
  amount: number;
  date: Date;
  category: (typeof RECEIPT_CATEGORIES)[number];
  close?: () => void;
  showLabel?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
      }}
    >
      <DialogTrigger
        onClick={() => {
          close?.();
        }}
        className="w-16 h-full rounded-none m-0 outline-none cursor-pointer flex flex-col gap-1 items-center justify-center"
      >
        <Pencil className="size-5 text-gray-600" />
        {showLabel && (
          <span className="text-xs tracking-wider text-gray-600">Edit</span>
        )}
      </DialogTrigger>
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

type ReceiptFormValues = z.input<typeof receiptSchema>;
type Props = {
  merchant?: string;
  amount?: number;
  date?: Date;
  category?: (typeof RECEIPT_CATEGORIES)[number];
  id?: number;
  setIsOpen: (open: boolean) => void;
};

function Form({ merchant, amount, date, category, id, setIsOpen }: Props) {
  const [currency, setCurrency] = useState<string | null>(null);
  const form = useForm<ReceiptFormValues, unknown, ReceiptSchema>({
    resolver: zodResolver(receiptSchema),
    defaultValues: {
      merchant: merchant || "",
      amount: typeof amount === "number" ? String(amount) : amount,
      date: date ? new Date(date) : new Date(),
      category: category || "OTHER",
      currency: currency || DEFAULT_CURRENCY,
    },
  });

  const fetchPreferences = async () => {
    const res = await fetch(env.API_BASE_URL + "/api/preferences", {
      credentials: "include",
    });

    const jsonData = (await res.json().catch(() => null)) as ApiResponse<{
      id: number;
      currency: string;
    }> | null;

    if (!res.ok) {
      throw new Error(jsonData?.message || "Failed to fetch preferences");
    }

    if (jsonData?.data.currency) {
      setCurrency(jsonData.data.currency);
    } else {
      setCurrency(DEFAULT_CURRENCY);
    }

    return jsonData;
  };

  useQuery({
    queryKey: ["preferences"],
    queryFn: fetchPreferences,
  });

  const [message, setMessage] = useState<Message | null>(null);

  const navigate = useNavigate();

  const saveReceipt = async (formData: ReceiptSchema) => {
    const dirtyFields = form.formState.dirtyFields;
    const changed = Object.fromEntries(
      Object.keys(dirtyFields).map((k) => [
        k,
        formData[k as keyof typeof formData],
      ]),
    ) as Partial<ReceiptSchema>;

    const { date: changedDate, ...rest } = changed;

    const res = await fetch(env.API_BASE_URL + "/api/receipts/" + id, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...rest,
        ...(changedDate ? { date: format(changedDate, "yyyy-MM-dd") } : {}),
      }),
      credentials: "include",
    });

    const jsonData = (await res.json().catch(() => null)) as ApiResponse | null;

    if (!res.ok) {
      throw new Error(
        jsonData?.message || "We couldn't save the receipt, Please try again.",
      );
    }

    if (jsonData?.success === false) {
      throw new Error(
        jsonData.message || "We couldn't save the receipt, Please try again.",
      );
    }
  };

  const mutation = useMutation({
    mutationFn: saveReceipt,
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
    if (!currency) {
      return setMessage({
        success: false,
        message: "Please select the preferred currency in the account settings",
      });
    }
    mutation.mutate({
      merchant: data.merchant,
      amount: data.amount,
      category: data.category,
      date: data.date,
      currency: currency,
    });
  };

  return (
    <form
      // eslint-disable-next-line @typescript-eslint/no-misused-promises
      onSubmit={form.handleSubmit(onSubmit)}
      className="w-full flex flex-col gap-4"
    >
      <FieldGroup className="flex flex-col gap-4">
        <Controller
          name="merchant"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="merchant">Merchant</FieldLabel>

              <InputGroup>
                <InputGroupInput
                  {...field}
                  id="merchant"
                  aria-invalid={fieldState.invalid}
                  autoComplete="off"
                  placeholder="e.g. Whole Foods"
                  className="placeholder:text-sm placeholder:tracking-wider"
                />
                <InputGroupAddon align="inline-start">
                  <Store className="text-muted-foreground" />
                </InputGroupAddon>
              </InputGroup>

              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="amount"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="amount">Amount</FieldLabel>

              <InputGroup>
                <InputGroupInput
                  id="amount"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  onChange={field.onChange}
                  value={
                    typeof field.value === "string" ||
                    typeof field.value === "number"
                      ? String(field.value)
                      : ""
                  }
                  type="text"
                  inputMode="decimal"
                  aria-invalid={fieldState.invalid}
                  autoComplete="off"
                  placeholder="0.00"
                  className="placeholder:text-sm placeholder:tracking-wider"
                />
                <InputGroupAddon align="inline-start">
                  <span className="text-muted-foreground">{currency}</span>
                </InputGroupAddon>
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="date"
          control={form.control}
          render={() => (
            <Field>
              <FieldLabel htmlFor="date">Date</FieldLabel>
              <DatePicker defaultValue={form.getValues("date")} form={form} />
            </Field>
          )}
        />

        <Controller
          name="category"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="category">Category</FieldLabel>

              <div className="flex flex-wrap gap-2">
                {RECEIPT_CATEGORIES.map((category) => {
                  const isSelected = category === field.value;

                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => field.onChange(category)}
                      className={
                        "px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 " +
                        (isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground hover:bg-border")
                      }
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
      {message && (
        <p
          className={`text-sm ${message.success ? "text-green-500" : "text-red-500"}`}
        >
          {message.message}
        </p>
      )}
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
