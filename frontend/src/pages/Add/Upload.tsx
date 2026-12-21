import { useDropzone } from "react-dropzone";
import React, { useState } from "react";
import { Upload as UploadIcon } from "lucide-react";
import { receiptSchema } from "@/schema";
import { Spinner } from "../../components/ui/spinner";
import { Button } from "../../components/ui/button";
import { useMutation } from "@tanstack/react-query";
import type { ReceiptSchema } from "./types";
import { analyzeReceipt } from "@/services/api";

const ANALYZE_ERROR =
  "We couldn't analyze the receipt. Please try again or enter details manually.";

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

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [], "application/pdf": [] },
    maxFiles: 1,
    maxSize: 1024 * 1024 * 10, // 10MB limit
  });

  return (
    <div className="flex flex-col gap-10 justify-center items-center min-h-52">
      <p className="text-center text-gray-500">
        Upload your receipt and we'll extract the details automatically.
      </p>
      {/* Dropzone */}
      {!mutation.isPending ? (
        <div
          {...getRootProps()}
          style={{
            border: "2px dashed #ccc",
            borderRadius: "8px",
            padding: "40px",
            textAlign: "center",
            cursor: "pointer",
            background: isDragActive ? "#f0f8ff" : "#fafafa",
          }}
          className="w-full hover:bg-blue-50! hover:border-blue-300! hover:border-2! hover:border-dashed! cursor-pointer transition"
        >
          <input {...getInputProps()} />
          {isDragActive ? (
            <p>Drop the receipt here...</p>
          ) : (
            <div className="bg-blue-100 w-fit mx-auto mb-2 p-2 rounded-md">
              <UploadIcon className="bg-blue-100 text-blue-400" />
            </div>
          )}
          <p>Tab to upload receipt</p>
          <p style={{ color: "#aaa", fontSize: "12px" }}>
            PNG, JPG or PDF up to 10MB
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2">
          <Spinner />
          <p className="text-gray-600">Analyzing receipt...</p>
        </div>
      )}
      {/* Add a link to the form to allow manual entry */}
      {!mutation.isPending && (
        <div className="text-sm text-muted-foreground flex flex-col items-center">
          <p className="m-0">Don't have a receipt image ?</p>
          <Button
            type="button"
            onClick={() => setStep("form")}
            className="text-blue-500 m-0 p-0 text-xs"
            variant="link"
          >
            Enter details manually
          </Button>
        </div>
      )}
      {error && <p className="text-red-500 text-center">{error}</p>}
    </div>
  );
}
