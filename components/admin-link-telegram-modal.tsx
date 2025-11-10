"use client"

import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { FaTimes, FaTelegramPlane, FaSpinner, FaCheck } from "react-icons/fa"
import { useAccount } from "wagmi"
import { adminGetMe } from "@/services/admin"
import { useToast } from "@/components/ui/use-toast"

interface AdminLinkTelegramModalProps {
  isOpen: boolean
  onClose: () => void
  onLinked?: () => void
}

const BOT_USERNAME = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "derhex_otc_bot";

export default function AdminLinkTelegramModal({ isOpen, onClose, onLinked }: AdminLinkTelegramModalProps) {
  const { address } = useAccount();
  const { toast } = useToast();
  const [isWaiting, setIsWaiting] = useState(false);
  const [isLinked, setIsLinked] = useState(false);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Clean up polling when modal closes
  useEffect(() => {
    if (!isOpen) {
      setIsWaiting(false);
      setIsLinked(false);
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    }
  }, [isOpen]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  const checkLinkStatus = async () => {
    try {
      const adminData = await adminGetMe();
      if (adminData.hasTelegramLinked) {
        setIsLinked(true);
        setIsWaiting(false);
        
        // Clear polling
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }

        // Show success and close modal
        toast({
          title: "Success!",
          description: "Telegram account linked successfully",
        });

        setTimeout(() => {
          onLinked?.(); // Call this first to refresh parent data
          onClose();
        }, 1500);
      }
    } catch (error) {
      console.error("Error checking link status:", error);
    }
  };

  const handleLinkTelegram = () => {
    if (!address) return;
    
    // Use admin prefix to distinguish from regular user linking
    const telegramUrl = `https://t.me/${BOT_USERNAME}?start=admin_${address}`;
    window.open(telegramUrl, '_blank');
    
    // Start waiting state and polling
    setIsWaiting(true);
    
    // Check immediately after a short delay
    setTimeout(checkLinkStatus, 1000);
    
    // Start polling every 3 seconds to check if linking is complete
    pollIntervalRef.current = setInterval(checkLinkStatus, 3000);
    
    // Stop polling after 1 minute if not linked (should be much faster now)
    setTimeout(() => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
        setIsWaiting(false);
        toast({
          title: "Timeout",
          description: "Telegram linking timed out. Please try again or check if you used the correct wallet address.",
          variant: "destructive",
        });
      }
    }, 60000); // 1 minute
  };

  return (
    <AnimatePresence>
      {isOpen && (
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
              <div>
                <h2 className="font-space-grotesk text-2xl font-bold text-white">Link Admin Telegram</h2>
                <p className="text-gray-400 font-space-grotesk text-sm">Link your Telegram for admin notifications</p>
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

            {/* Content */}
            <div className="text-center">
              {isLinked ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-center">
                    <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
                      <FaCheck className="text-white text-2xl" />
                    </div>
                  </div>
                  <p className="text-green-400 font-space-grotesk font-semibold">
                    Telegram Linked Successfully!
                  </p>
                  <p className="text-gray-300 font-space-grotesk text-sm">
                    Your admin account is now connected to Telegram.
                  </p>
                </div>
              ) : isWaiting ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-center">
                    <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center">
                      <FaSpinner className="text-white text-2xl animate-spin" />
                    </div>
                  </div>
                  <p className="text-blue-400 font-space-grotesk font-semibold">
                    Waiting for Telegram Confirmation
                  </p>
                  <p className="text-gray-300 font-space-grotesk text-sm">
                    Click the "START" button in the Telegram bot to complete the linking. This window will automatically update when done.
                  </p>
                  <button
                    onClick={() => {
                      setIsWaiting(false);
                      if (pollIntervalRef.current) {
                        clearInterval(pollIntervalRef.current);
                        pollIntervalRef.current = null;
                      }
                    }}
                    className="text-gray-400 hover:text-white text-sm underline"
                  >
                    Cancel waiting
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  <p className="text-gray-300 font-space-grotesk">
                    Link your connected wallet to your Telegram account for admin notifications and deal management. Make sure your wallet is connected before proceeding.
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleLinkTelegram}
                    disabled={!address}
                    className="w-full px-6 py-4 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-space-grotesk font-semibold transition-colors flex items-center justify-center gap-3"
                  >
                    <FaTelegramPlane />
                    Link Admin Telegram
                  </motion.button>
                  {!address && (
                    <p className="text-xs text-red-400 font-space-grotesk">
                      Please connect your wallet first
                    </p>
                  )}
                  <p className="text-xs text-gray-500 font-space-grotesk">
                    You will be redirected to Telegram. Click "START" in the bot to complete the linking process.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}