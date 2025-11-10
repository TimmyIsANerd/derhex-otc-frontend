"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { FaSearch, FaFileAlt } from "react-icons/fa"
import Header from "./header"

export default function UserDocuments() {
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("All Status")
  const [sortOrder, setSortOrder] = useState("Latest First")

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/10 to-gray-900">
      <Header />

      <div className="container mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="font-space-grotesk text-4xl font-bold text-white mb-2">User Documents</h1>
          <p className="text-gray-400 font-space-grotesk">Manage and view your document history</p>
        </div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6 mb-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search documents..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
              />
            </div>

            <select
              value="All"
              className="px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
            >
              <option>All</option>
              <option>Contracts</option>
              <option>Reports</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
            >
              <option>All Status</option>
              <option>Active</option>
              <option>Pending</option>
              <option>Completed</option>
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
            >
              <option>Latest First</option>
              <option>Oldest First</option>
              <option>Name A-Z</option>
            </select>
          </div>
        </motion.div>

        {/* Empty State */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-12 text-center"
        >
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
            className="w-24 h-24 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <FaFileAlt className="text-4xl text-gray-400" />
          </motion.div>

          <h3 className="font-space-grotesk font-semibold text-white text-xl mb-2">No documents found</h3>
          <p className="text-gray-400 font-space-grotesk mb-6 max-w-md mx-auto">
            We couldn't find any documents matching your current search and filter criteria.
          </p>

          <div className="space-y-2 text-sm text-gray-400 font-space-grotesk">
            <p>Try adjusting your search or filter criteria:</p>
            <ul className="list-disc list-inside space-y-1 max-w-md mx-auto">
              <li>Clear your search term</li>
              <li>Change the status filter to "All Status"</li>
              <li>Select "All" for document type</li>
            </ul>
          </div>

          <motion.button
            whileHover={{
              scale: 1.02,
              boxShadow: "0 0 25px rgba(123, 78, 238, 0.4)",
            }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setSearchTerm("")
              setStatusFilter("All Status")
              setSortOrder("Latest First")
            }}
            className="mt-6 px-6 py-3 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded-lg font-space-grotesk font-semibold hover:from-[#8B5EFE] hover:to-purple-500 transition-all shadow-lg"
          >
            Clear All Filters
          </motion.button>
        </motion.div>
      </div>
    </div>
  )
}
