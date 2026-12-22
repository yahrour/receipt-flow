import { authClient } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { ReceiptSchema } from "@/components/AddReceipt/types";
import Form from "@/components/AddReceipt/Form";
import Upload from "@/components/AddReceipt/Upload";
import AuthRequired from "@/components/AuthRequired";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function AddReceipt() {
  const { data: session, isLoading } = useQuery({
    queryKey: ["session"],
    queryFn: () => authClient.getSession(),
  });

  const [data, setData] = useState<ReceiptSchema | null>(null);
  const [step, setStep] = useState<"upload" | "form">("upload");
  const [dirty, setDirty] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  if (isLoading) {
    return (
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <Spinner className="size-7" />
      </div>
    );
  }
  if (!session?.data?.user) {
    return <AuthRequired />;
  }

  const stepIndex = step === "upload" ? 1 : 2;

  const handleBack = () => {
    if (dirty) {
      setConfirmLeave(true);
      return;
    }
    setStep("upload");
  };

  return (
    <div className="space-y-8 mx-auto">
      <div className="flex items-center gap-2">
        {step === "form" && (
          <button
            type="button"
            aria-label="Go back"
            onClick={handleBack}
            className="cursor-pointer rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
          </button>
        )}
        <h1 className="font-heading text-3xl font-medium max-sm:text-2xl">
          Add Receipt
        </h1>
      </div>
      <div className="flex gap-2">
        {[1, 2].map((segment) => (
          <div
            key={segment}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors",
              segment <= stepIndex ? "bg-primary" : "bg-muted",
            )}
          />
        ))}
      </div>
      {step === "upload" && <Upload setData={setData} setStep={setStep} />}
      {step === "form" && (
        <Form
          merchant={data?.merchant}
          amount={data?.amount}
          date={data?.date}
          category={data?.category}
          extracted={data !== null}
          onDirtyChange={setDirty}
        />
      )}

      <AlertDialog
        open={confirmLeave}
        onOpenChange={(open) => {
          if (!open) setConfirmLeave(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this receipt?</AlertDialogTitle>
            <AlertDialogDescription>
              Your changes won't be saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setConfirmLeave(false);
                setDirty(false);
                setStep("upload");
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
