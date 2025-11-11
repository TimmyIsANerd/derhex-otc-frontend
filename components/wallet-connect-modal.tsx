"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { FaTimes, FaSpinner, FaCheck, FaExclamationTriangle, FaEthereum, FaWallet, FaLink } from "react-icons/fa" // Import specific icons
import { useConnect, useAccount, useDisconnect } from "wagmi"
import { useRouter } from "next/navigation"
import { useAuthStatus } from "@/hooks/use-auth-status";
import { linkWalletToTelegram } from "@/services/bot"; // Assuming this function exists or will be created

interface WalletConnectModalProps {
  isOpen: boolean
  onClose: () => void
  onConnect: () => void
}

export default function WalletConnectModal({ isOpen, onClose, onConnect }: WalletConnectModalProps) {
  const router = useRouter()
  const { connectors, connect, isPending, error } = useConnect()
  const { isConnected, address } = useAccount()
  const { disconnect } = useDisconnect()
  const { isTelegramAuthenticated } = useAuthStatus();
  const [isConnecting, setIsConnecting] = useState(false)
  const [connectionSuccess, setConnectionSuccess] = useState(false)
  const [showLinkPrompt, setShowLinkPrompt] = useState(false);
  const [isLinking, setIsLinking] = useState(false);
  const [linkSuccess, setLinkSuccess] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const handleConnect = async (connector: any) => {
    try {
      setIsConnecting(true);
      const result = await connect({ connector });
      if (result?.accounts?.length > 0) {
        setConnectionSuccess(true);
        if (isTelegramAuthenticated) {
          setShowLinkPrompt(true);
        } else {
          setTimeout(() => {
            onConnect();
            router.push("/dashboard/otc-desk");
          }, 1500);
        }
      } else {
        setIsConnecting(false);
      }
    } catch (err) {
      console.error("Connection failed:", err);
      setIsConnecting(false);
    }
  }

  const handleLinkWallet = async () => {
    if (!address) return;
    setIsLinking(true);
    setLinkError(null);
    try {
      await linkWalletToTelegram(address);
      setLinkSuccess(true);
      setTimeout(() => {
        onClose();
        router.push("/dashboard/otc-desk");
      }, 1500);
    } catch (err) {
      console.error("Failed to link wallet:", err);
      setLinkError("Failed to link wallet. Please try again.");
      setIsLinking(false);
    }
  };

  const handleSkipLink = () => {
    onClose();
    router.push("/dashboard/otc-desk");
  };

  const getWalletIcon = (connectorId: string) => {
    switch (connectorId) {
      case "metaMask":
      case "metaMaskSDK":
      case "io.metamask":
        return <FaEthereum className="text-orange-500" />
      case "coinbaseWallet":
      case "coinbaseWalletSDK":
      case "com.coinbase.wallet":
        return <FaWallet className="text-blue-500" />
      case "walletConnect":
        return <FaLink className="text-blue-400" />
      case "com.brave.wallet":
        return <FaWallet className="text-orange-600" />
      case "com.trustwallet.app":
        return <FaWallet className="text-blue-600" />
      default:
        return <FaWallet className="text-gray-400" />
    }
  }

  const getWalletName = (connectorId: string) => {
    // Handle common wallet IDs
    switch (connectorId) {
      case "metaMask":
      case "metaMaskSDK":
        return "MetaMask"
      case "coinbaseWallet":
      case "coinbaseWalletSDK":
        return "Coinbase Wallet"
      case "walletConnect":
        return "WalletConnect"
      case "com.brave.wallet":
        return "Brave Wallet"
      case "com.trustwallet.app":
        return "Trust Wallet"
      case "io.metamask":
        return "MetaMask"
      case "com.coinbase.wallet":
        return "Coinbase Wallet"
      default:
        // Try to extract a readable name from the connector ID
        // e.g., "com.brave.wallet" -> "Brave Wallet"
        if (connectorId.includes('.')) {
          const parts = connectorId.split('.')
          const name = parts[parts.length - 1]
          // Capitalize first letter and add "Wallet" if not present
          const formatted = name.charAt(0).toUpperCase() + name.slice(1)
          return formatted.toLowerCase().includes('wallet') ? formatted : `${formatted} Wallet`
        }
        return connectorId
    }
  }

  if (linkSuccess) {
    return (
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="bg-gray-900/95 backdrop-blur-xl border border-purple-500/30 rounded-2xl p-8 w-full max-w-md text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6"
              >
                <FaCheck className="text-2xl text-white" />
              </motion.div>
              <h2 className="font-space-grotesk text-2xl font-bold text-white mb-2">Wallet Linked!</h2>
              <p className="text-gray-400 font-space-grotesk mb-4">
                Your wallet has been successfully linked to your Telegram account.
              </p>
              <p className="text-gray-400 font-space-grotesk text-sm">Redirecting to dashboard...</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  if (showLinkPrompt) {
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
              className="bg-gray-900/95 backdrop-blur-xl border border-purple-500/30 rounded-2xl p-8 w-full max-w-md text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="font-space-grotesk text-2xl font-bold text-white mb-4">Link Wallet to Telegram?</h2>
              <p className="text-gray-400 font-space-grotesk mb-6">
                You are logged in with Telegram. Do you want to link your connected wallet ({address?.slice(0, 6)}...{address?.slice(-4)}) to your Telegram account?
              </p>
              {linkError && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 font-space-grotesk text-sm">
                  {linkError}
                </div>
              )}
              <div className="flex justify-center gap-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLinkWallet}
                  disabled={isLinking}
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-space-grotesk font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  {isLinking && <FaSpinner className="animate-spin" />}
                  {isLinking ? "Linking..." : "Yes, Link Wallet"}
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSkipLink}
                  className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg font-space-grotesk font-semibold transition-colors"
                >
                  No, Skip for now
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  if (connectionSuccess) {
    return (
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="bg-gray-900/95 backdrop-blur-xl border border-purple-500/30 rounded-2xl p-8 w-full max-w-md text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6"
              >
                <FaCheck className="text-2xl text-white" />
              </motion.div>
              <h2 className="font-space-grotesk text-2xl font-bold text-white mb-2">Wallet Connected!</h2>
              <p className="text-gray-400 font-space-grotesk mb-4">
                Successfully connected to {address?.slice(0, 6)}...{address?.slice(-4)}
              </p>
              <p className="text-gray-400 font-space-grotesk text-sm">Redirecting to dashboard...</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    )
  }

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
                <h2 className="font-space-grotesk text-2xl font-bold text-white">Connect Wallet</h2>
                <p className="text-gray-400 font-space-grotesk text-sm">Choose your preferred wallet to connect</p>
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

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-3"
              >
                <FaExclamationTriangle className="text-red-400" />
                <div>
                  <div className="text-red-400 font-space-grotesk font-semibold">Connection Failed</div>
                  <div className="text-red-300 text-sm font-space-grotesk">{error.message || "Please try again"}</div>
                </div>
              </motion.div>
            )}

            {/* Wallet Options */}
            <div className="space-y-3 mb-6">
              {connectors.map((connector) => (
                <motion.button
                  key={connector.id}
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleConnect(connector)}
                  disabled={isConnecting || isPending}
                  className="w-full p-4 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700 hover:border-purple-500/50 rounded-xl flex items-center gap-4 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="text-2xl">{getWalletIcon(connector.id)}</div>
                  <div className="flex-1 text-left">
                    <div className="text-white font-space-grotesk font-semibold">{getWalletName(connector.id)}</div>
                    <div className="text-gray-400 text-sm font-space-grotesk">
                      {(connector.id === "metaMask" || connector.id === "metaMaskSDK" || connector.id === "io.metamask") && "Connect using MetaMask browser extension"}
                      {(connector.id === "coinbaseWallet" || connector.id === "coinbaseWalletSDK" || connector.id === "com.coinbase.wallet") && "Connect using Coinbase Wallet"}
                      {connector.id === "walletConnect" && "Connect using WalletConnect protocol"}
                      {connector.id === "com.brave.wallet" && "Connect using Brave browser wallet"}
                      {connector.id === "com.trustwallet.app" && "Connect using Trust Wallet"}
                      {!["metaMask", "metaMaskSDK", "io.metamask", "coinbaseWallet", "coinbaseWalletSDK", "com.coinbase.wallet", "walletConnect", "com.brave.wallet", "com.trustwallet.app"].includes(connector.id) && `Connect using ${getWalletName(connector.id)}`}
                    </div>
                  </div>
                  {(isConnecting || isPending) && (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                    >
                      <FaSpinner className="text-purple-400" />
                    </motion.div>
                  )}
                </motion.button>
              ))}
            </div>

            {/* Footer */}
            <div className="text-center">
              <p className="text-xs text-gray-500 font-space-grotesk mb-4">
                By connecting a wallet, you agree to our Terms of Service and Privacy Policy
              </p>

              {isConnected && (
                <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <div className="text-green-400 font-space-grotesk text-sm">
                    ✅ Already connected: {address?.slice(0, 6)}...{address?.slice(-4)}
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    onClick={() => {
                      disconnect();
                      router.push("/");
                    }}
                    className="mt-2 text-red-400 hover:text-red-300 transition-colors font-space-grotesk text-sm underline"
                  >
                    Disconnect
                  </motion.button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
