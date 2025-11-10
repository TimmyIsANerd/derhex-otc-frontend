"use client"

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Trash2, AlertTriangle } from "lucide-react";

import { adminDeleteAdmin, AdminListItem } from "@/services/admin";
import { AdminToasts } from "@/lib/toast-utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface DeleteAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdminDeleted: () => void;
  admin: AdminListItem | null;
  isLastSuperAdmin?: boolean;
}

const deleteAdminSchema = z.object({
  confirmUsername: z.string().min(1, "Please enter the username to confirm"),
});

type DeleteAdminFormValues = z.infer<typeof deleteAdminSchema>;

export default function DeleteAdminModal({
  isOpen,
  onClose,
  onAdminDeleted,
  admin,
  isLastSuperAdmin = false,
}: DeleteAdminModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<DeleteAdminFormValues>({
    resolver: zodResolver(deleteAdminSchema),
    defaultValues: {
      confirmUsername: "",
    },
  });

  const onSubmit = async (data: DeleteAdminFormValues) => {
    if (!admin) return;

    // Validate username confirmation
    if (data.confirmUsername !== admin.username) {
      form.setError("confirmUsername", {
        type: "manual",
        message: "Username does not match",
      });
      return;
    }

    // Prevent deletion of last super admin
    if (isLastSuperAdmin) {
      AdminToasts.lastSuperAdmin();
      return;
    }

    setIsLoading(true);
    try {
      const response = await adminDeleteAdmin(admin.id);
      if (response.success) {
        AdminToasts.adminDeleted(admin.username);
        form.reset();
        onAdminDeleted();
        onClose();
      } else {
        AdminToasts.deleteFailed(new Error(response.message || "Failed to delete admin"));
      }
    } catch (error) {
      AdminToasts.deleteFailed(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      form.reset();
      onClose();
    }
  };

  if (!admin) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <Trash2 className="h-5 w-5" />
            Delete Admin Account
          </DialogTitle>
          <DialogDescription>
            This action cannot be undone. This will permanently delete the admin account.
          </DialogDescription>
        </DialogHeader>

        {/* Warning for last super admin */}
        {isLastSuperAdmin && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Cannot delete:</strong> This is the last super admin account. 
              At least one super admin must exist to manage the system.
            </AlertDescription>
          </Alert>
        )}

        {/* Admin details */}
        <div className="rounded-lg border p-4 bg-muted/50">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm font-medium">Username:</span>
              <span className="text-sm">{admin.username}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Role:</span>
              <span className={`text-sm capitalize ${
                admin.role === 'super' ? 'text-orange-600 font-semibold' : 'text-blue-600'
              }`}>
                {admin.role}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Created:</span>
              <span className="text-sm">
                {new Date(admin.createdAt).toLocaleDateString()}
              </span>
            </div>
            {admin.lastLogin && (
              <div className="flex justify-between">
                <span className="text-sm font-medium">Last Login:</span>
                <span className="text-sm">
                  {new Date(admin.lastLogin).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="confirmUsername"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Type <code className="bg-muted px-1 py-0.5 rounded text-sm">{admin.username}</code> to confirm
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={`Enter "${admin.username}" to confirm`}
                      disabled={isLoading || isLastSuperAdmin}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    This confirmation helps prevent accidental deletions
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                variant="destructive"
                disabled={isLoading || isLastSuperAdmin}
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Admin
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}