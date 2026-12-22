"use client";

import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import type { UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useEffect, useState } from "react";
import type { ReceiptFormValues, ReceiptSchema } from "./types";

export function DatePicker({
  defaultValue,
  form,
}: {
  defaultValue?: Date;
  form?: UseFormReturn<ReceiptFormValues, unknown, ReceiptSchema>;
}) {
  const [date, setDate] = useState<Date | undefined>(defaultValue);

  useEffect(() => {
    if (date) {
      form?.setValue("date", date, { shouldDirty: true });
    }
  }, [date, form]);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            data-empty={!date}
            className="justify-start h-10! px-3! py-2! text-left font-normal data-[empty=true]:text-muted-foreground"
          />
        }
      >
        <CalendarIcon />
        {date ? format(date, "PPP") : <span>Pick a date</span>}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar mode="single" selected={date} onSelect={setDate} />
      </PopoverContent>
    </Popover>
  );
}
