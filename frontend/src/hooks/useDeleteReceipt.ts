import { useMutation } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { deleteReceipt } from "@/services/api";
import { queryClient } from "@/main";

/**
 * Deletes a receipt with a loading toast that always resolves to success or
 * error — a failed delete never leaves a stuck "Deleting…" toast.
 */
export function useDeleteReceipt() {
  const mutation = useMutation({ mutationFn: deleteReceipt });

  const remove = async (id: number) => {
    const toastId = toast.loading("Deleting…", {
      position: "top-center",
      closeOnClick: true,
      draggable: true,
    });

    try {
      await mutation.mutateAsync(id);
      await queryClient.invalidateQueries({ queryKey: ["receipts"] });
      toast.update(toastId, {
        render: "Receipt deleted",
        type: "success",
        isLoading: false,
        autoClose: 2000,
      });
    } catch {
      toast.update(toastId, {
        render: "Couldn't delete the receipt",
        type: "error",
        isLoading: false,
        autoClose: 2000,
      });
    }
  };

  return { remove, isPending: mutation.isPending };
}
