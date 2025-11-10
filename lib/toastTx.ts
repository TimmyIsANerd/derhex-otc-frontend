import { toast } from "sonner";

interface Messages<T> {
  pending: string;
  success: string | ((result: T) => string);
  error?: string;
}

export async function toastTx<T>(promise: Promise<T>, messages: Messages<T>): Promise<T> {
  const id = toast.loading(messages.pending);
  try {
    const result = await promise;
    const successMsg = typeof messages.success === "function" ? messages.success(result) : messages.success;
    toast.success(successMsg, { id });
    return result;
  } catch (e: any) {
    const msg = e?.shortMessage || e?.message || messages.error || "Transaction failed";
    toast.error(msg, { id });
    throw e;
  }
}
