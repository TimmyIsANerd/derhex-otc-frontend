"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { FaWallet } from "react-icons/fa"
import WalletConnectModal from "./wallet-connect-modal"
import { useRouter } from "next/navigation"
import useAuth from "@/hooks/useAuth"

export default function AuthScreen() {
  const [showWalletModal, setShowWalletModal] = useState(false)
  const router = useRouter()
  const { isAuth, loading } = useAuth()

  useEffect(() => {
    if (!loading && isAuth) {
      router.push("/dashboard/otc-desk")
    }
  }, [isAuth, loading, router])

  const handleWalletConnect = () => {
    if (isAuth) {
      router.push("/dashboard/otc-desk")
    } else {
      setShowWalletModal(true)
    }
  }

  const handleWalletConnected = () => {
    setShowWalletModal(false)
    router.push("/dashboard/otc-desk")
  }

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/20 to-gray-900 flex items-center justify-center p-4">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div
            className="absolute top-1/4 left-1/4 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.3, 0.5, 0.3],
            }}
            transition={{
              duration: 8,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
            }}
          />
          <motion.div
            className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"
            animate={{
              scale: [1.2, 1, 1.2],
              opacity: [0.2, 0.4, 0.2],
            }}
            transition={{
              duration: 10,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
            }}
          />
        </div>

        {/* Main authentication card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="bg-gray-900/80 backdrop-blur-xl border border-purple-500/20 rounded-2xl p-8 shadow-2xl">
            {/* Logo and branding */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="text-center mb-8"
            >
              <div className="flex justify-center mb-6">
                <motion.div whileHover={{ scale: 1.05 }} transition={{ type: "spring", stiffness: 300 }}>
                  <img src="/derhex-logo.png" alt="Derhex OTC" width={80} height={80} className="mx-auto" />
                </motion.div>
              </div>
              <h1 className="font-space-grotesk text-3xl font-bold text-white mb-2">Welcome to Derhex</h1>
              <p className="font-space-grotesk text-gray-400 text-sm">Your gateway to secure OTC crypto trading</p>
            </motion.div>

            {/* Authentication buttons */}
            <div className="space-y-4">
              {/* Connect Wallet Button */}
              <motion.button
                onClick={isAuth ? () => router.push("/dashboard/otc-desk") : handleWalletConnect}
                whileHover={{
                  scale: 1.02,
                  boxShadow: "0 0 25px rgba(123, 78, 238, 0.3)",
                }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 300 }}
                className="w-full bg-gradient-to-r from-[#7B4EEE] to-purple-600 hover:from-[#8B5EFE] hover:to-purple-500 text-white font-space-grotesk font-semibold py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all duration-300 shadow-lg hover:shadow-purple-500/25"
              >
                <FaWallet className="text-xl" />
                {isAuth ? "Go to Dashboard" : "Connect Wallet to Continue"}
              </motion.button>
            </div>

            {/* Footer text */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="mt-8 text-center"
            >
              <p className="text-xs text-gray-500 font-space-grotesk">
                By continuing, you agree to our Terms of Service and Privacy Policy
              </p>
            </motion.div>
          </div>

          {/* Subtle glow effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-2xl blur-xl -z-10"></div>
        </motion.div>
      </div>

      {/* Wallet Connect Modal */}
      <WalletConnectModal
        isOpen={showWalletModal}
        onClose={() => {
          setShowWalletModal(false);
          if (isAuth) {
            router.push("/dashboard/otc-desk");
          }
        }}
        onConnect={handleWalletConnected}
      />
    </>
  )
}