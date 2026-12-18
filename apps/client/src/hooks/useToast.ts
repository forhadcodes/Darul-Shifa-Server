'use client';

import { toast, type ExternalToast } from 'sonner';

/**
 * Sonner toast helpers — the only feedback mechanism in the client.
 * Always use Sonner toasts and ShadCN dialogs instead of native browser dialogs.
 */
export function useToast() {
  return {
    toast,
    success: (message: string, options?: ExternalToast) =>
      toast.success(message, options),
    error: (message: string, options?: ExternalToast) =>
      toast.error(message, options),
    info: (message: string, options?: ExternalToast) =>
      toast.info(message, options),
    warning: (message: string, options?: ExternalToast) =>
      toast.warning(message, options),
    loading: (message: string, options?: ExternalToast) =>
      toast.loading(message, options),
    promise: toast.promise,
    dismiss: toast.dismiss,
  };
}
