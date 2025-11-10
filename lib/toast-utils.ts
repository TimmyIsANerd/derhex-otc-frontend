import { toast } from "sonner";
import { AdminServiceError } from "@/services/admin";

// Toast configuration
const TOAST_DURATION = 5000;
const ERROR_TOAST_DURATION = 7000;

// Success toast with consistent styling
export function showSuccessToast(message: string, description?: string) {
  toast.success(message, {
    description,
    duration: TOAST_DURATION,
    className: "border-green-500 bg-green-50 text-green-900",
  });
}

// Error toast with enhanced error handling
export function showErrorToast(error: unknown, fallbackMessage: string = "An error occurred") {
  let message = fallbackMessage;
  let description: string | undefined;

  if (error instanceof AdminServiceError) {
    message = error.message;
    if (error.errors && Object.keys(error.errors).length > 0) {
      // Show field-specific errors
      const fieldErrors = Object.entries(error.errors)
        .map(([field, msg]) => `${field}: ${msg}`)
        .join(", ");
      description = fieldErrors;
    }
  } else if (error instanceof Error) {
    message = error.message;
  } else if (typeof error === 'string') {
    message = error;
  }

  toast.error(message, {
    description,
    duration: ERROR_TOAST_DURATION,
    className: "border-red-500 bg-red-50 text-red-900",
  });
}

// Info toast for neutral messages
export function showInfoToast(message: string, description?: string) {
  toast.info(message, {
    description,
    duration: TOAST_DURATION,
    className: "border-blue-500 bg-blue-50 text-blue-900",
  });
}

// Warning toast for cautionary messages
export function showWarningToast(message: string, description?: string) {
  toast.warning(message, {
    description,
    duration: TOAST_DURATION,
    className: "border-yellow-500 bg-yellow-50 text-yellow-900",
  });
}

// Loading toast for long-running operations
export function showLoadingToast(message: string, description?: string) {
  return toast.loading(message, {
    description,
    className: "border-gray-500 bg-gray-50 text-gray-900",
  });
}

// Dismiss a specific toast
export function dismissToast(toastId: string | number) {
  toast.dismiss(toastId);
}

// Admin-specific toast messages
export const AdminToasts = {
  // Success messages
  adminCreated: () => showSuccessToast(
    "Admin created successfully",
    "The new administrator account has been created and is ready to use."
  ),
  
  adminUpdated: () => showSuccessToast(
    "Admin updated successfully",
    "The administrator account has been updated with the new information."
  ),
  
  adminDeleted: (username: string) => showSuccessToast(
    "Admin deleted successfully",
    `The administrator account "${username}" has been permanently removed.`
  ),

  // Error messages
  createFailed: (error: unknown) => showErrorToast(
    error,
    "Failed to create admin account"
  ),
  
  updateFailed: (error: unknown) => showErrorToast(
    error,
    "Failed to update admin account"
  ),
  
  deleteFailed: (error: unknown) => showErrorToast(
    error,
    "Failed to delete admin account"
  ),
  
  loadFailed: (error: unknown) => showErrorToast(
    error,
    "Failed to load admin data"
  ),

  // Warning messages
  noChanges: () => showInfoToast(
    "No changes made",
    "The form was submitted without any modifications."
  ),
  
  lastSuperAdmin: () => showWarningToast(
    "Cannot delete last super admin",
    "At least one super administrator must remain in the system."
  ),

  // Network/loading messages
  networkError: () => showErrorToast(
    new Error("Network error. Please check your connection and try again."),
    "Connection failed"
  ),
  
  unauthorized: () => showErrorToast(
    new Error("You don't have permission to perform this action."),
    "Access denied"
  ),
};

// Confirmation toast for destructive actions
export function showConfirmationToast(
  message: string,
  onConfirm: () => void,
  onCancel?: () => void
) {
  const toastId = toast(message, {
    duration: 10000,
    action: {
      label: "Confirm",
      onClick: () => {
        onConfirm();
        toast.dismiss(toastId);
      },
    },
    cancel: {
      label: "Cancel",
      onClick: () => {
        onCancel?.();
        toast.dismiss(toastId);
      },
    },
    className: "border-orange-500 bg-orange-50 text-orange-900",
  });
  
  return toastId;
}