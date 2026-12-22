import {
  Car,
  Film,
  HeartPulse,
  Plane,
  ReceiptText,
  ShoppingBag,
  ShoppingBasket,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCategory } from "@/lib/format";
import type { ReceiptCategory } from "@/types";

type CategoryIcon = {
  icon: LucideIcon;
  colorClass: string;
  bgClass: string;
};

const CATEGORY_ICONS: Record<ReceiptCategory, CategoryIcon> = {
  GROCERY: {
    icon: ShoppingBasket,
    colorClass: "text-green-400",
    bgClass: "bg-green-100",
  },
  RESTAURANT: {
    icon: UtensilsCrossed,
    colorClass: "text-orange-400",
    bgClass: "bg-orange-100",
  },
  TRANSPORT: {
    icon: Car,
    colorClass: "text-blue-400",
    bgClass: "bg-blue-100",
  },
  ENTERTAINMENT: {
    icon: Film,
    colorClass: "text-purple-400",
    bgClass: "bg-purple-100",
  },
  HEALTH: {
    icon: HeartPulse,
    colorClass: "text-red-400",
    bgClass: "bg-red-100",
  },
  SHOPPING: {
    icon: ShoppingBag,
    colorClass: "text-pink-400",
    bgClass: "bg-pink-100",
  },
  UTILITY: {
    icon: Zap,
    colorClass: "text-yellow-400",
    bgClass: "bg-yellow-100",
  },
  TRAVEL: {
    icon: Plane,
    colorClass: "text-cyan-400",
    bgClass: "bg-cyan-100",
  },
  OTHER: {
    icon: ReceiptText,
    colorClass: "text-slate-600",
    bgClass: "bg-slate-100",
  },
};

export function ReceiptIcon({
  category,
  showLabel = false,
}: {
  category: ReceiptCategory;
  showLabel?: boolean;
}) {
  const {
    icon: Icon,
    colorClass,
    bgClass,
  } = CATEGORY_ICONS[category] ?? CATEGORY_ICONS.OTHER;

  if (showLabel) {
    return (
      <div
        className={cn(
          bgClass,
          "py-1 px-2 space-x-2 rounded-md inline-flex items-center justify-center",
        )}
      >
        <Icon className={cn(colorClass, "size-4")} />
        <span className={cn("text-sm", colorClass)}>
          {formatCategory(category)}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        bgClass,
        "p-2.5 rounded-lg inline-flex items-center justify-center",
      )}
    >
      <Icon className={cn(colorClass, "size-5 stroke-2")} />
    </div>
  );
}
