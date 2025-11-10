"use client"

import { motion } from "framer-motion"
import { FaWallet, FaSignOutAlt, FaCopy, FaCheck } from "react-icons/fa"
import { useAccount, useDisconnect, useBalance } from "wagmi"
import { useState } from "react"

export default function WalletStatus() {
  const { address, isConnected, chain } = useAccount()
  const { disconnect } = useDisconnect()
  const { data: balance } = useBalance({ address })
  const [copied, setCopied] = useState(false)

  const copyAddress = async () => {
    if (address) {
      await navigator.clipboard.writeText(address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (!isConnected || !address) {
    return null
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6 mb-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
            <FaWallet className="text-white" />
          </div>
          <div>
            <div className="text-white font-space-grotesk font-semibold">Wallet Connected</div>
            <div className="text-gray-400 text-sm font-space-grotesk">{chain?.name || "Unknown Network"}</div>
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => disconnect()}
          className="p-2 text-gray-400 hover:text-red-400 transition-colors"
          title="Disconnect Wallet"
        >
          <FaSignOutAlt />
        </motion.button>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
          <div>
            <div className="text-gray-400 text-sm font-space-grotesk">Address</div>
            <div className="text-white font-space-grotesk font-mono">
              {address.slice(0, 6)}...{address.slice(-4)}
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={copyAddress}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            {copied ? <FaCheck className="text-green-400" /> : <FaCopy />}
          </motion.button>
        </div>

        {balance && (
          <div className="p-3 bg-gray-800/30 rounded-lg">
            <div className="text-gray-400 text-sm font-space-grotesk">Balance</div>
            <div className="text-white font-space-grotesk font-semibold">
              {Number.parseFloat(balance.formatted).toFixed(4)} {balance.symbol}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
