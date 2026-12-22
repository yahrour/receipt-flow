import { Button } from "../ui/button";

export function ReceiptErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center">
      <h3 className="text-lg font-semibold">Couldn't load your receipts</h3>
      <p className="mt-1 mb-6 max-w-xs text-sm text-muted-foreground">
        There was a problem reaching the server. Check your connection and try
        again.
      </p>
      <Button variant="outline" className="cursor-pointer" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
