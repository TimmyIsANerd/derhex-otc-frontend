"use client"

import { motion } from "framer-motion";
import { FaTimes, FaTrash } from "react-icons/fa";

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  itemName?: string;
}

export default function DeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  itemName = "item",
}: DeleteConfirmationModalProps) {
  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-gray-900/95 backdrop-blur-xl border border-purple-500/30 rounded-2xl p-8 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-space-grotesk text-2xl font-bold text-white">Confirm Deletion</h2>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <FaTimes />
          </motion.button>
        </div>

        <p className="text-gray-300 font-space-grotesk mb-8">
          Are you sure you want to delete this {itemName}? This action cannot be undone.
        </p>

        <div className="flex justify-end gap-4">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClose}
            className="px-6 py-3 bg-gray-800/50 border border-gray-600 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
          >
            Cancel
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onConfirm}
            className="flex items-center gap-2 px-6 py-3 bg-red-600/50 border border-red-500/30 text-white rounded-lg font-space-grotesk font-semibold hover:bg-red-700/50 transition-all shadow-lg"
          >
            <FaTrash className="text-sm" /> Delete
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}