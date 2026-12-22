import { Controller } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { Store } from "lucide-react";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { DatePicker } from "@/components/AddReceipt/DatePicker";
import type {
  ReceiptFormValues,
  ReceiptSchema,
} from "@/components/AddReceipt/types";
import { RECEIPT_CATEGORIES } from "@/constants";
import { cn } from "@/lib/utils";

type ReceiptForm = UseFormReturn<ReceiptFormValues, unknown, ReceiptSchema>;

export function ReceiptFields({
  form,
  currency,
}: {
  form: ReceiptForm;
  currency: string | null;
}) {
  return (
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
                    className={cn(
                      "px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                      isSelected
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:bg-border",
                    )}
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
  );
}
