"use client"

import { motion, AnimatePresence } from "framer-motion"
import { FaTimes, FaTelegramPlane } from "react-icons/fa"
import { useAccount } from "wagmi"

interface LinkAccountModalProps {
  isOpen: boolean
  onClose: () => void
}

const BOT_USERNAME = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "derhex_otc_bot";

export default function LinkAccountModal({ isOpen, onClose }: LinkAccountModalProps) {
  const { address } = useAccount();

  const handleLinkAccount = () => {
    if (!address) return;
    const telegramUrl = `https://t.me/${BOT_USERNAME}?start=${address}`;
    window.open(telegramUrl, '_blank');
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
                <h2 className="font-space-grotesk text-2xl font-bold text-white">Link Your Account</h2>
                <p className="text-gray-400 font-space-grotesk text-sm">Link your Telegram to create an order</p>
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
                <p className="text-gray-300 font-space-grotesk mb-6">
                    To create an order, you must first link your connected wallet to your Telegram account. This is a one-time process for security and communication.
                </p>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleLinkAccount}
                    className="w-full px-6 py-4 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-space-grotesk font-semibold transition-colors flex items-center justify-center gap-3"
                >
                    <FaTelegramPlane />
                    Link with Telegram
                </motion.button>
                <p className="text-xs text-gray-500 font-space-grotesk mt-4">
                    You will be redirected to Telegram to confirm the action.
                </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
