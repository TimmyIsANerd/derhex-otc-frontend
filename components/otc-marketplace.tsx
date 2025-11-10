"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { FaSearch, FaFilter, FaPlus, FaEye, FaEnvelope, FaBoxOpen, FaCopy } from "react-icons/fa"
import Header from "./header"
import { CreateOrderModal } from "./create-order-modal"
import OrderDetailsModal from "./order-details-modal"
import RequestAssetModal from "./request-asset-modal"
import ContactOrderOwnerModal from "./contact-order-owner-modal"
import LinkAccountModal from "./link-account-modal"
import { useLinkStatus } from "@/hooks/use-link-status"

interface Order {
  id?: string;
  orderType: 'buy' | 'sell';
  assetName?: string;
  assetChain?: string;
  assetAddress?: string;
  description?: string;
  targetValuation?: number;
  sizeToOffer?: number;
  approxFVD?: number;
  minimalBid?: number;
  vestingSchedule?: string;
  isNegotiable?: boolean;
  reassignmentType?: string;
  allowReassignment?: boolean;
  contactMethod?: 'telegram' | 'whatsapp' | 'email' | 'discord' | null;
  contactInfo?: string;
  assetType?: 'unlocked-asset' | 'saft' | 'safe';
  additionalInformation?: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  creator?: string;
  date?: string;
  avatar?: string;
}

// OrderCardSkeleton component
const OrderCardSkeleton = () => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.3 }}
    className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6"
  >
    <div className="flex justify-between items-start mb-4">
      <div className="h-6 w-24 bg-gray-700 rounded-full animate-pulse"></div>
      <div className="h-8 w-20 bg-gray-700 rounded-lg animate-pulse"></div>
    </div>

    <div className="flex items-center gap-3 mb-4">
      <div className="w-10 h-10 bg-gray-700 rounded-full animate-pulse"></div>
      <div className="h-6 w-40 bg-gray-700 rounded-lg animate-pulse"></div>
    </div>

    <div className="grid grid-cols-2 gap-4 mb-6">
      <div>
        <div className="h-4 w-24 bg-gray-700 rounded mb-1 animate-pulse"></div>
        <div className="h-6 w-32 bg-gray-700 rounded animate-pulse"></div>
      </div>
      <div>
        <div className="h-4 w-24 bg-gray-700 rounded mb-1 animate-pulse"></div>
        <div className="h-6 w-32 bg-gray-700 rounded animate-pulse"></div>
      </div>
      <div>
        <div className="h-4 w-24 bg-gray-700 rounded mb-1 animate-pulse"></div>
        <div className="h-6 w-32 bg-gray-700 rounded animate-pulse"></div>
      </div>
      <div>
        <div className="h-4 w-24 bg-gray-700 rounded mb-1 animate-pulse"></div>
        <div className="h-6 w-32 bg-gray-700 rounded animate-pulse"></div>
      </div>
    </div>

    <div className="flex justify-between items-center">
      <div className="h-4 w-20 bg-gray-700 rounded animate-pulse"></div>
      <div className="flex gap-2">
        <div className="h-10 w-24 bg-gray-700 rounded-lg animate-pulse"></div>
        <div className="h-10 w-24 bg-gray-700 rounded-lg animate-pulse"></div>
      </div>
    </div>
  </motion.div>
);

import { getOrders } from "@/services/orders";
import { toast } from "sonner";

const formatValuation = (value: number | undefined): string => {
  if (value === undefined || value === null) {
    return 'N/A';
  }
  if (value >= 1_000_000_000) {
    const num = value / 1_000_000_000;
    return `${Number(num.toFixed(1))}B`;
  }
  if (value >= 1_000_000) {
    const num = value / 1_000_000;
    return `${Number(num.toFixed(1))}M`;
  }
  if (value >= 1_000) {
    const num = value / 1_000;
    return `${Number(num.toFixed(1))}K`;
  }
  return value.toString();
};

const truncateString = (str: string | undefined, num: number = 10) => {
  if (!str) return undefined;
  if (str.length <= num) {
    return str;
  }
  return str.slice(0, num) + "...";
};

const formatDate = (dateString: string | undefined): string => {
  if (!dateString) {
    return 'N/A';
  }
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-based
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

export default function OTCMarketplace() {
  const [orders, setOrders] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>({});
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;
  const [searchTerm, setSearchTerm] = useState("");
  const [assetTypeFilter, setAssetTypeFilter] = useState("All"); // "All", "unlocked-asset", "saft", "safe"
  const [orderTypeFilter, setOrderTypeFilter] = useState("All"); // "All", "buy", "sell"
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [showLinkAccountModal, setShowLinkAccountModal] = useState(false);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [showRequestAsset, setShowRequestAsset] = useState(false);
  const [selectedOrderData, setSelectedOrderData] = useState<Order | null>(null);
  const [showContactOwner, setShowContactOwner] = useState(false);
  const [loading, setLoading] = useState(true); // Add loading state
  const totalPages = pagination.total ? Math.ceil(pagination.total / limit) : 0;

  const { isLinked, isLoadingStatus, refetchStatus } = useLinkStatus();

  const fetchOrders = async (page: number, limit: number, searchTerm: string, assetType: string, orderType: string) => {
    setLoading(true); // Set loading to true before fetching
    try {
      const data = await getOrders(page, limit, searchTerm, assetType, orderType);
      setOrders(data.orders);
      setPagination(data.pagination);
    } catch (error) {
      console.error("Failed to fetch orders:", error);
    } finally {
      setLoading(false); // Set loading to false after fetching (whether success or error)
    }
  };

  useEffect(() => {
    fetchOrders(currentPage, limit, searchTerm, assetTypeFilter, orderTypeFilter);
  }, [currentPage, searchTerm, assetTypeFilter, orderTypeFilter]);

  const handleOrderCreated = () => {
    fetchOrders(currentPage, limit, searchTerm, assetTypeFilter, orderTypeFilter); // Re-fetch orders when a new one is created
  };

  const handleCreateOrderClick = async () => {
    // Always refetch the status when the button is clicked to get the latest data
    const { data } = await refetchStatus();
    if (data?.isLinked) {
      setShowCreateOrder(true);
    } else {
      setShowLinkAccountModal(true);
    }
  };

  const handleOrderDetails = (order: Order) => {
    setSelectedOrderData(order)
    setShowOrderDetails(true)
  }

  const handleContactOwner = (order: Order) => {
    setSelectedOrderData(order);
    setShowContactOwner(true);
  };

  const handleCopyOrderId = async (order: Order) => {
    const oid = order.id;
    if (!oid) {
      toast.error('No order ID available');
      return;
    }
    try {
      await navigator.clipboard.writeText(oid);
      toast.success('Order ID copied');
    } catch (e) {
      toast.error('Failed to copy');
    }
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/10 to-gray-900">
      <div className="container mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6">
            <div>
              <h1 className="font-space-grotesk text-4xl font-bold text-white mb-2">OTC Marketplace</h1>
              <p className="text-gray-400 font-space-grotesk">
                Trade assets directly with other users. Post your buy/sell intentions and connect with counterparties.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <motion.a
                href="/dashboard/my-orders"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 border border-purple-500/30 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
              >
                <FaEye className="text-sm" />
                My Orders
              </motion.a>
              <motion.button
                onClick={() => setShowRequestAsset(true)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 border border-purple-500/30 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
              >
                <FaPlus className="text-sm" />
                Request Asset
              </motion.button>
              <motion.button
                onClick={handleCreateOrderClick}
                whileHover={{
                  scale: 1.02,
                  boxShadow: "0 0 25px rgba(123, 78, 238, 0.4)",
                }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded-lg font-space-grotesk font-semibold hover:from-[#8B5EFE] hover:to-purple-500 transition-all shadow-lg"
              >
                <FaPlus className="text-sm" />
                Create Order
              </motion.button>
            </div>
          </div>
        </div>

        {/* Filters Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6 mb-8"
        >
          <div className="flex items-center gap-2 mb-4">
            <FaFilter className="text-purple-400" />
            <h2 className="font-space-grotesk font-semibold text-white">Filters</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search assets or users..."
                value={searchTerm}
                onChange={(e) => {setSearchTerm(e.target.value); setCurrentPage(1);}}
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
              />
            </div>

            <select
              value={assetTypeFilter}
              onChange={(e) => {setAssetTypeFilter(e.target.value); setCurrentPage(1);}}
              className="px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
            >
              <option value="All">All Assets</option>
              <option value="unlocked-asset">Unlocked Assets</option>
              <option value="saft">SAFT</option>
              <option value="safe">SAFE</option>
            </select>

            <select
              value={orderTypeFilter}
              onChange={(e) => {setOrderTypeFilter(e.target.value); setCurrentPage(1);}}
              className="px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
            >
              <option value="All">All Orders</option>
              <option value="buy">Buy Orders</option>
              <option value="sell">Sell Orders</option>
            </select>
          </div>
        </motion.div>

        {/* Orders Grid */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {Array.from({ length: limit }).map((_, index) => (
              <OrderCardSkeleton key={index} />
            ))}
          </div>
        ) : orders.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {orders.map((order, index) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6 hover:border-purple-500/40 transition-all duration-300"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${order.orderType === "buy"
                        ? "bg-red-500/20 text-red-400 border border-red-500/30"
                        : "bg-green-500/20 text-green-400 border border-green-500/30"
                        }`}
                    >
                      {order.orderType === "buy" ? "WANT TO BUY" : "WANT TO SELL"}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-green-400">${formatValuation(order.targetValuation)}</div>
                    <div className="text-sm text-gray-400">FDV</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                    {order.assetName?.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-space-grotesk font-semibold text-white text-lg">{order.assetName}</h3>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <div className="text-sm text-gray-400 mb-1">Order ID:</div>
                    <div className="flex items-center gap-2">
                      <code className="text-xs text-gray-300">{order.id ? `${order.id.slice(0,6)}...${order.id.slice(-4)}` : '—'}</code>
                      {order.id && (
                        <button
                          onClick={() => handleCopyOrderId(order)}
                          className="inline-flex items-center gap-1 rounded border border-gray-700 px-2 py-0.5 text-xs text-gray-200 hover:bg-gray-800"
                          aria-label="Copy order ID"
                          title="Copy order ID"
                        >
                          <FaCopy className="text-[10px]" /> Copy
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-400 mb-1">Target Valuation:</div>
                    <div className="text-white font-semibold">${formatValuation(order.targetValuation)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-400 mb-1">Size to Offer:</div>
                    <div className="text-white font-semibold">{order.sizeToOffer ? order.sizeToOffer.toLocaleString() : 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-400 mb-1">Minimal Bid:</div>
                    <div className="text-white font-semibold">{order.minimalBid ? order.minimalBid.toLocaleString() : 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-400 mb-1">Created by:</div>
                    <div className="text-white font-semibold">{truncateString(order.creator) || 'Unknown'}</div>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <div className="text-sm text-gray-400">{formatDate(order.date)}</div>
                  <div className="flex gap-2">
                    <motion.button
                      onClick={() => handleOrderDetails(order)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-4 py-2 bg-gray-800/50 border border-gray-600 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
                    >
                      Details
                    </motion.button>
                    <motion.button
                      onClick={() => handleContactOwner(order)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-4 py-2 bg-gray-800/50 border border-gray-600 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all flex items-center gap-2"
                    >
                      <FaEnvelope className="text-sm" />
                      Contact
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col items-center justify-center py-20 text-gray-400"
          >
            <FaBoxOpen className="text-6xl mb-4 text-purple-500" />
            <h3 className="font-space-grotesk text-xl font-semibold mb-2">No Orders Found</h3>
            <p className="text-center mb-6">It looks like there are no OTC orders available right now. Be the first to create one!</p>
            <motion.button
              onClick={handleCreateOrderClick}
              whileHover={{
                scale: 1.05,
                boxShadow: "0 0 25px rgba(123, 78, 238, 0.4)",
              }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded-lg font-space-grotesk font-semibold hover:from-[#8B5EFE] hover:to-purple-500 transition-all shadow-lg"
            >
              <FaPlus className="text-sm" />
              Create New Order
            </motion.button>
          </motion.div>
        )}

        <div className="flex justify-center mt-8">
          <button
            disabled={currentPage === 1}
            onClick={() => handlePageChange(currentPage - 1)}
            className="mr-2 px-4 py-2 bg-gray-800/50 border border-gray-600 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
          >
            Previous
          </button>
          {totalPages > 1 && Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              disabled={currentPage === page}
              onClick={() => handlePageChange(page)}
              className={`mr-2 px-4 py-2 border rounded-lg font-space-grotesk transition-all ${currentPage === page
                  ? "bg-purple-600 border-purple-500 text-white"
                  : "bg-gray-800/50 border-gray-600 text-white hover:bg-gray-700/50"
                }`}
            >
              {page}
            </button>
          ))}
          <button
            disabled={!pagination.total || currentPage * limit >= pagination.total}
            onClick={() => handlePageChange(currentPage + 1)}
            className="px-4 py-2 bg-gray-800/50 border border-gray-600 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
          >
            Next
          </button>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showCreateOrder && <CreateOrderModal isOpen={showCreateOrder} onClose={() => setShowCreateOrder(false)} onOrderCreated={handleOrderCreated} />}
        {showLinkAccountModal && <LinkAccountModal isOpen={showLinkAccountModal} onClose={() => setShowLinkAccountModal(false)} />}
        {showOrderDetails && selectedOrderData && (
          <OrderDetailsModal order={selectedOrderData} onClose={() => setShowOrderDetails(false)} />
        )}
        {showRequestAsset && <RequestAssetModal onClose={() => setShowRequestAsset(false)} />}
        {showContactOwner && selectedOrderData && (
          <ContactOrderOwnerModal isOpen={showContactOwner} order={selectedOrderData} onClose={() => setShowContactOwner(false)} />
        )}
      </AnimatePresence>
    </div>
  )
}