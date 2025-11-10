"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { FaRocket, FaExclamationTriangle } from "react-icons/fa"

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/20 to-gray-900 flex items-center justify-center p-4 text-center relative overflow-hidden">
      {/* Animated background elements - consistent with auth screen */}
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

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10 bg-gray-900/80 backdrop-blur-xl border border-purple-500/20 rounded-2xl p-8 shadow-2xl max-w-2xl w-full"
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="flex justify-center mb-6"
        >
          <FaExclamationTriangle className="text-6xl text-red-500" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="font-space-grotesk text-5xl md:text-6xl font-bold text-white mb-4"
        >
          404 - Lost in the Cosmos?
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="font-space-grotesk text-gray-400 text-lg mb-8 max-w-md mx-auto"
        >
          It seems you've ventured into uncharted digital territory. The page you're looking for might be orbiting a
          different blockchain, or perhaps it never existed.
        </motion.p>

        <Link href="/" passHref>
          <motion.button
            whileHover={{
              scale: 1.05,
              boxShadow: "0 0 25px rgba(123, 78, 238, 0.4)",
            }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300 }}
            className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-[#7B4EEE] to-purple-600 hover:from-[#8B5EFE] hover:to-purple-500 text-white font-space-grotesk font-semibold rounded-xl transition-all duration-300 shadow-lg hover:shadow-purple-500/25"
          >
            <FaRocket className="text-xl" />
            Return to Base
          </motion.button>
        </Link>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="font-space-grotesk text-gray-500 text-sm mt-8"
        >
          Don't worry, we'll get you back to secure ground.
        </motion.p>
      </motion.div>

      {/* Subtle glow effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-2xl blur-xl -z-10"></div>
    </div>
  )
}
