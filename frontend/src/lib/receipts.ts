import { format, isToday, isYesterday } from "date-fns";
import type { Receipt } from "@/types";

export type ReceiptGroup = {
  label: string;
  receipts: Receipt[];
};

/** Groups receipts into Today / Yesterday / "MONTH DD, YYYY" buckets. */
export function groupReceiptsByDay(receipts: Receipt[]): ReceiptGroup[] {
  const groups = new Map<string, Receipt[]>();

  for (const receipt of receipts) {
    let label: string;
    if (isToday(receipt.receipt_date)) {
      label = "TODAY";
    } else if (isYesterday(receipt.receipt_date)) {
      label = "YESTERDAY";
    } else {
      label = format(receipt.receipt_date, "MMMM dd, yyyy").toUpperCase();
    }

    const bucket = groups.get(label);
    if (bucket) {
      bucket.push(receipt);
    } else {
      groups.set(label, [receipt]);
    }
  }

  return [...groups.entries()].map(([label, items]) => ({
    label,
    receipts: items,
  }));
}
