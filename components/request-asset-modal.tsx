"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { FaTimes, FaCheck, FaSpinner } from "react-icons/fa"
import { createRequest } from "@/services/requests";
import { useToast } from "@/components/ui/use-toast";

interface RequestAssetModalProps {
  onClose: () => void
}

export default function RequestAssetModal({ onClose }: RequestAssetModalProps) {
  const [formData, setFormData] = useState({
    assetName: "",
    description: "",
    approxFDV: "",
    contactMethod: "Telegram",
    contactInfo: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const { toast } = useToast();

  const contactMethods = ["Telegram", "WhatsApp", "Email", "Discord"];

  const handleSubmit = async () => {
    if (!formData.assetName || !formData.contactInfo) {
        toast({
            title: "Missing Fields",
            description: "Please fill out all required fields.",
            variant: "destructive",
        });
        return;
    }

    setIsSubmitting(true);
    try {
        await createRequest(formData);
        toast({
            title: "Success!",
            description: "Your asset request has been submitted.",
        });
        onClose();
    } catch (error) {
        console.error("Failed to create request:", error);
        toast({
            title: "Submission Failed",
            description: "There was an error submitting your request. Please try again.",
            variant: "destructive",
        });
    } finally {
        setIsSubmitting(false);
    }
  };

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
        className="bg-gray-900/95 backdrop-blur-xl border border-purple-500/30 rounded-2xl p-8 w-full max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="font-space-grotesk text-2xl font-bold text-white">Request New Asset</h2>
            <p className="text-gray-400 font-space-grotesk">Submit a request to add a new asset to the marketplace.</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <FaTimes />
          </motion.button>
        </div>

        {/* Form */}
        <div className="space-y-6 mb-8">
          <div>
            <label className="block text-white font-space-grotesk mb-2">Asset Name *</label>
            <input
              type="text"
              value={formData.assetName}
              onChange={(e) => setFormData({ ...formData, assetName: e.target.value })}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
              placeholder="Commercial Real Estate Fund"
            />
          </div>

          <div>
            <label className="block text-white font-space-grotesk mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk resize-none"
              placeholder="Describe the asset..."
            />
          </div>

          <div>
            <label className="block text-white font-space-grotesk mb-2">Approx FDV</label>
            <input
              type="text"
              value={formData.approxFDV}
              onChange={(e) => setFormData({ ...formData, approxFDV: e.target.value })}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
              placeholder="$10,000,000"
            />
            <div className="text-sm text-gray-400 mt-1">Approximate Fully Diluted Valuation</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-white font-space-grotesk mb-2">Contact Method *</label>
              <div className="relative">
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk text-left flex items-center justify-between"
                >
                  <span>{formData.contactMethod}</span>
                  <motion.div animate={{ rotate: showDropdown ? 180 : 0 }} className="text-gray-400">
                    ▼
                  </motion.div>
                </button>

                <AnimatePresence>
                  {showDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-10"
                    >
                      {contactMethods.map((method) => (
                        <motion.button
                          key={method}
                          whileHover={{ backgroundColor: "rgba(123, 78, 238, 0.1)" }}
                          onClick={() => {
                            setFormData({ ...formData, contactMethod: method })
                            setShowDropdown(false)
                          }}
                          className="w-full px-4 py-3 text-left text-white hover:bg-purple-500/10 transition-colors font-space-grotesk flex items-center gap-2"
                        >
                          {formData.contactMethod === method && <FaCheck className="text-green-400 text-sm" />}
                          {method}
                        </motion.button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div>
              <label className="block text-white font-space-grotesk mb-2">Contact Info *</label>
              <input
                type="text"
                value={formData.contactInfo}
                onChange={(e) => setFormData({ ...formData, contactInfo: e.target.value })}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
                placeholder="@username or contact details"
              />
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex justify-end gap-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClose}
            className="px-6 py-3 bg-gray-800/50 border border-gray-600 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
          >
            Cancel
          </motion.button>

          <motion.button
            whileHover={{
              scale: 1.02,
              boxShadow: "0 0 25px rgba(123, 78, 238, 0.4)",
            }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-6 py-3 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded-lg font-space-grotesk font-semibold hover:from-[#8B5EFE] hover:to-purple-500 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSubmitting && <FaSpinner className="animate-spin" />}
            {isSubmitting ? "Submitting..." : "Submit Application"}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  )
}
