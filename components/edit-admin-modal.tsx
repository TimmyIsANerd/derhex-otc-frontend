"use client"

import { useState } from "react";
import { UserCog } from "lucide-react";

import { adminUpdateAdmin, UpdateAdminRequest, AdminListItem } from "@/services/admin";
import { AdminToasts } from "@/lib/toast-utils";
import AdminForm, { EditAdminFormValues } from "@/components/admin-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";



interface EditAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdminUpdated: () => void;
  admin: AdminListItem | null;
}



export default function EditAdminModal({
  isOpen,
  onClose,
  onAdminUpdated,
  admin,
}: EditAdminModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async (data: EditAdminFormValues) => {
    if (!admin) return;

    setIsLoading(true);
    try {
      // Only include fields that have changed or been provided
      const updateData: UpdateAdminRequest = {};
      
      if (data.role !== admin.role) {
        updateData.role = data.role;
      }
      
      if (data.password && data.password.trim() !== "") {
        updateData.password = data.password;
      }

      // If no changes were made, show a message
      if (Object.keys(updateData).length === 0) {
        AdminToasts.noChanges();
        return;
      }

      const response = await adminUpdateAdmin(admin.id, updateData);
      if (response.success) {
        AdminToasts.adminUpdated();
        onAdminUpdated();
        onClose();
      } else {
        AdminToasts.updateFailed(new Error(response.message || "Failed to update admin"));
      }
    } catch (error) {
      AdminToasts.updateFailed(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  if (!admin) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" aria-describedby="edit-admin-description">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5" />
            Edit Admin: {admin?.username}
          </DialogTitle>
          <DialogDescription id="edit-admin-description">
            Update the role or password for this administrator account.
          </DialogDescription>
        </DialogHeader>

        {admin && (
          <AdminForm
            mode="edit"
            initialValues={{
              username: admin.username,
              role: admin.role,
            }}
            onSubmit={onSubmit}
            isLoading={isLoading}
            autoFocus={isOpen}
          >
            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Updating...
                  </>
                ) : (
                  <>
                    <UserCog className="h-4 w-4 mr-2" />
                    Update Admin
                  </>
                )}
              </Button>
            </div>
          </AdminForm>
        )}
      </DialogContent>
    </Dialog>
  );
}