import type { RECEIPT_CATEGORIES } from "@/constants";
import { DEFAULT_CURRENCY } from "@/constants";
import { fetchUserPreferences } from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useSwipeable } from "react-swipeable";
import { EditReceiptDialog } from "./EditReceipt";
import { Button } from "../ui/button";
import { Trash2 } from "lucide-react";
import { ReceiptIcon } from "./ReceiptIcon";
import { useDeleteReceipt } from "@/hooks/useDeleteReceipt";
import { formatCategory, formatMoney } from "@/lib/format";

type Props = {
  receipt: {
    id: number;
    merchant: string;
    category: (typeof RECEIPT_CATEGORIES)[number];
    amount: number;
    date: Date;
  };
  firstOne: boolean;
  lastOne: boolean;
};

export function Receipt({ receipt, firstOne, lastOne }: Props) {
  const REVEAL_WIDTH = 64;
  const { data: preferences } = useQuery({
    queryKey: ["preferences"],
    queryFn: fetchUserPreferences,
  });
  const currency = preferences?.data.currency ?? DEFAULT_CURRENCY;
  const { remove } = useDeleteReceipt();

  const [offset, setOffset] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [editing, setEditing] = useState(false);
  const startOffset = useRef(0);

  const handlers = useSwipeable({
    onSwipeStart: () => {
      startOffset.current = revealed ? -REVEAL_WIDTH : 0;
    },
    onSwiping: ({ deltaX }) => {
      const next = startOffset.current + deltaX;
      setOffset(Math.min(0, Math.max(-(REVEAL_WIDTH + 16), next)));
    },
    onSwipedLeft: () => {
      setOffset(-REVEAL_WIDTH);
      setRevealed(true);
    },
    onSwipedRight: () => {
      setOffset(0);
      setRevealed(false);
    },
    trackMouse: false,
    trackTouch: true,
    delta: { up: 10000, down: 10000, left: 10, right: 10 }, // ignore vertical swipes entirely
    preventScrollOnSwipe: true,
    swipeDuration: 500,
  });

  const close = () => {
    setOffset(0);
    setRevealed(false);
  };

  const activate = () => {
    if (revealed) {
      close();
      return;
    }
    setEditing(true);
  };

  return (
    <div className="relative overflow-hidden select-none">
      <div className="absolute inset-y-0 right-0 flex">
        <Button
          onClick={() => {
            void remove(receipt.id);
            close();
          }}
          variant="destructive"
          className={`w-16 h-full rounded-none ${firstOne ? "rounded-tr-xl" : "rounded-tr-none"} ${lastOne ? "rounded-br-xl" : "rounded-br-none"} m-0 cursor-pointer flex flex-col gap-1 justify-center`}
        >
          <Trash2 className="size-5" />
          <span className="text-xs tracking-wider">Delete</span>
        </Button>
      </div>

      <div
        {...handlers}
        style={{
          transform: `translateX(${offset}px)`,
          transition:
            offset === 0 || offset === -REVEAL_WIDTH
              ? "transform 0.25s ease"
              : "none",
        }}
        role="button"
        tabIndex={0}
        aria-label={`Edit receipt from ${receipt.merchant}`}
        className={`bg-card flex justify-between items-center p-3 relative z-10 cursor-pointer touch-pan-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 ${firstOne && lastOne ? "rounded-xl" : firstOne ? "rounded-t-xl" : lastOne ? "rounded-b-xl" : "rounded-none"} ${revealed && "rounded-tr-none rounded-br-none"}`}
        onClick={activate}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            activate();
          }
        }}
      >
        <div className="flex items-center gap-4">
          <ReceiptIcon category={receipt.category} />
          <div>
            <p className="font-medium capitalize m-0 p-0">{receipt.merchant}</p>
            <span className="text-sm text-muted-foreground">
              {formatCategory(receipt.category)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-medium">
            {formatMoney(receipt.amount, currency)}
          </span>
          <Button
            aria-label={`Delete receipt from ${receipt.merchant}`}
            variant="ghost"
            className="hidden cursor-pointer text-muted-foreground hover:text-destructive sm:inline-flex"
            onClick={(event) => {
              event.stopPropagation();
              void remove(receipt.id);
            }}
          >
            <Trash2 className="size-5" />
          </Button>
        </div>
      </div>

      <EditReceiptDialog
        open={editing}
        onOpenChange={setEditing}
        showTrigger={false}
        id={receipt.id}
        merchant={receipt.merchant}
        amount={receipt.amount}
        date={receipt.date}
        category={receipt.category}
      />
    </div>
  );
}
