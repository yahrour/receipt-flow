import { useDropzone, type FileRejection } from "react-dropzone";
import React, { useState } from "react";
import { Upload as UploadIcon } from "lucide-react";
import { receiptSchema } from "@/schema";
import { Spinner } from "../../components/ui/spinner";
import { Button } from "../../components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import type { ReceiptSchema } from "./types";
import { analyzeReceipt } from "@/services/api";

const ANALYZE_ERROR =
  "We couldn't analyze the receipt. Please try again or enter details manually.";

// Must match the backend (src/config/config.ts).
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function Upload({
  setData,
  setStep,
}: {
  setData: React.Dispatch<React.SetStateAction<ReceiptSchema | null>>;
  setStep: React.Dispatch<React.SetStateAction<"upload" | "form">>;
}) {
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: analyzeReceipt,
    onSuccess: ({ data }) => {
      const parsed = receiptSchema.safeParse({
        merchant: data.merchant,
        amount: data.amount,
        date: data.date ? new Date(data.date) : new Date(),
        category: data.category,
        currency: data.currency,
      });

      if (!parsed.success) {
        setError(ANALYZE_ERROR);
        return;
      }

      setData(parsed.data);
      setStep("form");
    },
    onError: () => setError(ANALYZE_ERROR),
  });

  const onDrop = (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setError(null);
    setData(null);

    mutation.mutate(file);
  };

  const onDropRejected = (rejections: FileRejection[]) => {
    const rejection = rejections[0];
    if (!rejection) return;

    const codes = rejection.errors.map((error) => error.code);
    if (codes.includes("file-too-large")) {
      setError("That file is too large. The maximum size is 5 MB.");
    } else if (codes.includes("file-invalid-type")) {
      setError(
        "That file type isn't supported. Upload a JPG, PNG or WEBP image.",
      );
    } else if (codes.includes("too-many-files")) {
      setError("Please upload one file at a time.");
    } else {
      setError(
        "We couldn't use that file. Upload a JPG, PNG or WEBP image up to 5 MB.",
      );
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    accept: { "image/jpeg": [], "image/png": [], "image/webp": [] },
    maxFiles: 1,
    maxSize: MAX_FILE_SIZE,
  });

  return (
    <div className="flex min-h-52 flex-col items-center justify-center gap-10">
      <p className="text-center text-muted-foreground">
        Upload your receipt and we'll extract the details automatically.
      </p>

      {!mutation.isPending ? (
        <div
          {...getRootProps()}
          className={cn(
            "w-full cursor-pointer rounded-xl border-2 border-dashed border-border bg-muted/30 p-10 text-center transition-colors",
            "hover:border-primary/50 hover:bg-muted/50",
            isDragActive && "border-primary bg-primary/5",
          )}
        >
          <input {...getInputProps()} />
          {isDragActive ? (
            <p className="font-medium">Drop the receipt here…</p>
          ) : (
            <div className="mx-auto mb-3 w-fit rounded-lg bg-primary/10 p-2 text-primary">
              <UploadIcon className="size-5" />
            </div>
          )}
          <p className="text-sm font-medium">Click to browse or drop a file</p>
          <p className="mt-1 text-xs text-muted-foreground">
            JPG, PNG or WEBP up to 5 MB
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2">
          <Spinner />
          <p className="text-muted-foreground">Analyzing receipt…</p>
        </div>
      )}

      {!mutation.isPending && (
        <div className="flex flex-col items-center text-sm text-muted-foreground">
          <p>Don't have a receipt image?</p>
          <Button
            type="button"
            onClick={() => {
              setData(null);
              setStep("form");
            }}
            className="m-0 p-0 text-xs"
            variant="link"
          >
            Enter details manually
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-center text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
