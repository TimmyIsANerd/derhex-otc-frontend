"use client"

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateRequest } from "@/services/requests";

const requestSchema = z.object({
  assetName: z.string().min(1, "Asset name is required"),
  description: z.string().optional(),
  approxFDV: z.string().optional(),
  contactMethod: z.enum(['Telegram', 'WhatsApp', 'Email', 'Discord']),
});

type RequestFormValues = z.infer<typeof requestSchema>;

interface EditRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRequestUpdated: () => void;
  requestToEdit: any;
}

export const EditRequestModal: React.FC<EditRequestModalProps> = ({ isOpen, onClose, onRequestUpdated, requestToEdit }) => {
  const { register, handleSubmit, formState: { errors }, reset } = useForm<RequestFormValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      assetName: requestToEdit?.assetName || "",
      description: requestToEdit?.description || "",
      approxFDV: requestToEdit?.approxFDV || "",
      contactMethod: requestToEdit?.contactMethod || "Telegram",
    },
  });

  useEffect(() => {
    if (requestToEdit) {
      reset({
        assetName: requestToEdit.assetName,
        description: requestToEdit.description,
        approxFDV: requestToEdit.approxFDV,
        contactMethod: requestToEdit.contactMethod,
      });
    }
  }, [requestToEdit, reset]);

  const onSubmit = async (data: RequestFormValues) => {
    try {
      await updateRequest(requestToEdit._id, data);
      toast.success("Request updated successfully!");
      onRequestUpdated();
      onClose();
    } catch (error) {
      console.error("Failed to update request:", error);
      toast.error("Failed to update request.");
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-gray-800 rounded-lg p-8 w-full max-w-md"
          >
            <h2 className="text-2xl font-bold text-white mb-4">Edit Request</h2>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="mb-4">
                <label htmlFor="assetName" className="block text-sm font-medium text-gray-300">Asset Name</label>
                <input
                  {...register("assetName")}
                  id="assetName"
                  className="mt-1 block w-full bg-gray-700 border-gray-600 rounded-md shadow-sm text-white p-2"
                />
                {errors.assetName && <p className="text-red-500 text-sm mt-1">{errors.assetName.message}</p>}
              </div>

              <div className="mb-4">
                <label htmlFor="description" className="block text-sm font-medium text-gray-300">Description</label>
                <textarea
                  {...register("description")}
                  id="description"
                  className="mt-1 block w-full bg-gray-700 border-gray-600 rounded-md shadow-sm text-white p-2"
                />
              </div>

              <div className="mb-4">
                <label htmlFor="approxFDV" className="block text-sm font-medium text-gray-300">Approx. FDV</label>
                <input
                  {...register("approxFDV")}
                  id="approxFDV"
                  className="mt-1 block w-full bg-gray-700 border-gray-600 rounded-md shadow-sm text-white p-2"
                />
              </div>

              <div className="mb-4">
                <label htmlFor="contactMethod" className="block text-sm font-medium text-gray-300">Contact Method</label>
                <select
                  {...register("contactMethod")}
                  id="contactMethod"
                  className="mt-1 block w-full bg-gray-700 border-gray-600 rounded-md shadow-sm text-white p-2"
                >
                  <option>Telegram</option>
                  <option>WhatsApp</option>
                  <option>Email</option>
                  <option>Discord</option>
                </select>
              </div>

              <div className="flex justify-end space-x-4">
                <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-600 text-white rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-purple-600 text-white rounded-lg">Update</button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
