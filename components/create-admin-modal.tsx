"use client"

import { useState } from "react";
import { UserPlus } from "lucide-react";

import { adminCreateAdmin, CreateAdminRequest } from "@/services/admin";
import { AdminToasts } from "@/lib/toast-utils";
import AdminForm, { CreateAdminFormValues } from "@/components/admin-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";



interface CreateAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdminCreated: () => void;
}



export default function CreateAdminModal({
  isOpen,
  onClose,
  onAdminCreated,
}: CreateAdminModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async (data: CreateAdminFormValues) => {
    setIsLoading(true);
    try {
      const response = await adminCreateAdmin(data);
      if (response.success) {
        AdminToasts.adminCreated();
        onAdminCreated();
        onClose();
      } else {
        AdminToasts.createFailed(new Error(response.message || "Failed to create admin"));
      }
    } catch (error) {
      AdminToasts.createFailed(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md transition-all duration-300 animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-2" aria-describedby="create-admin-description">
        <DialogHeader className="animate-in fade-in-0 slide-in-from-top-1 duration-500">
          <DialogTitle className="flex items-center gap-2 transition-colors duration-200 hover:text-blue-400">
            <UserPlus className="h-5 w-5 transition-transform duration-200 hover:scale-110" />
            Create New Admin
          </DialogTitle>
          <DialogDescription id="create-admin-description" className="animate-in fade-in-0 slide-in-from-top-2 duration-700">
            Create a new administrator account with the specified role and credentials.
          </DialogDescription>
        </DialogHeader>

        <div className="animate-in fade-in-0 slide-in-from-bottom-3 duration-1000">
          <AdminForm
            mode="create"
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
                className="transition-all duration-200 hover:bg-gray-800 hover:border-gray-600 hover:shadow-md disabled:opacity-50"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isLoading}
                className="transition-all duration-200 hover:shadow-lg hover:shadow-blue-500/25 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    <span className="animate-pulse-soft">Creating...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2 transition-transform duration-150 group-hover:scale-110" />
                    Create Admin
                  </>
                )}
              </Button>
            </div>
          </AdminForm>
        </div>
      </DialogContent>
    </Dialog>
  );
}