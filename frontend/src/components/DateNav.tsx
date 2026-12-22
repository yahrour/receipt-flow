import { ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";

export function DateNav({
  date,
  setDate,
}: {
  date: Date;
  setDate: React.Dispatch<React.SetStateAction<Date>>;
}) {
  const now = new Date();
  const isCurrentMonth =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth();

  const changeMonth = (delta: number) => {
    setDate((prev) => {
      const next = new Date(prev);
      next.setDate(1);
      next.setMonth(prev.getMonth() + delta);
      return next;
    });
  };

  return (
    <div className="inline-flex items-center justify-between gap-2 text-sm font-medium">
      <button
        type="button"
        aria-label="Previous month"
        onClick={() => changeMonth(-1)}
        className="cursor-pointer rounded-full p-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <ChevronLeft className="size-4" />
      </button>
      <div className="w-32 text-center">
        <span>{format(date, "MMMM yyyy")}</span>
      </div>
      <button
        type="button"
        aria-label="Next month"
        disabled={isCurrentMonth}
        onClick={() => changeMonth(1)}
        className="cursor-pointer rounded-full p-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
