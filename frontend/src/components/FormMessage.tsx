import { cn } from "@/lib/utils";
import type { Message } from "@/types";

export function FormMessage({ message }: { message: Message | null }) {
  if (!message) return null;

  return (
    <p
      className={cn(
        "text-sm",
        message.success ? "text-green-500" : "text-red-500",
      )}
    >
      {message.message}
    </p>
  );
}
