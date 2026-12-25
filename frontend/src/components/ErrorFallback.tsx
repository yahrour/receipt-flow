import { TriangleAlert } from "lucide-react";
import { Button } from "./ui/button";

type Props = {
  title: string;
  message: string;
};

export function ErrorFallback({ title, message }: Props) {
  return (
    <div
      role="alert"
      className="min-h-[90vh] flex items-center justify-center p-4"
    >
      <div className="max-w-sm w-full text-center">
        <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <TriangleAlert className="size-6" aria-hidden />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight mb-2">{title}</h1>
        <p className="text-sm text-muted-foreground mb-8 leading-relaxed">
          {message}
        </p>

        <div className="flex flex-col gap-2">
          <Button
            className="w-full cursor-pointer"
            onClick={() => window.location.reload()}
          >
            Reload
          </Button>
          <Button
            variant="outline"
            className="w-full cursor-pointer"
            onClick={() => window.location.assign("/")}
          >
            Go home
          </Button>
        </div>
      </div>
    </div>
  );
}
