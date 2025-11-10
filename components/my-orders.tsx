'use client'

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaEye, FaTrash, FaBoxOpen, FaEdit, FaEllipsisV } from "react-icons/fa";
import Link from "next/link";
import { toast } from "sonner";
import OrderDetailsModal from "./order-details-modal";
import DeleteConfirmationModal from "./delete-confirmation-modal";
import { CreateOrderModal } from "./create-order-modal"; // Re-using for edit
import { EditRequestModal } from "./edit-request-modal";
import EscrowCreationModal from "./escrow-creation-modal";
import { getMyOrders, deleteOrder } from "@/services/orders";
import { getRequests, deleteRequest } from "@/services/requests";

interface Order {
  id?: string;
  _id?: string; // legacy shape from Mongo; prefer id when available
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

interface Request {
  _id?: string;
  type: 'buy' | 'sell';
  assetName?: string;
  description?: string;
  approxFDV?: number;
  contactMethod: 'telegram' | 'whatsapp' | 'email' | 'discord' | null;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
}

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

export default function MyOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [orderPagination, setOrderPagination] = useState<any>({});
  const [requestPagination, setRequestPagination] = useState<any>({});
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [selectedOrderData, setSelectedOrderData] = useState<Order | null>(null);
  const [activeTab, setActiveTab] = useState("orders"); // 'orders' or 'requests'
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | undefined>(undefined);
  const [showEditOrder, setShowEditOrder] = useState(false); // State for edit modal
  const [orderToEdit, setOrderToEdit] = useState<Order | null>(null); // State to hold the order to edit
  const [showEditRequest, setShowEditRequest] = useState(false);
  const [requestToEdit, setRequestToEdit] = useState<Request | null>(null);

  const [showEscrowModal, setShowEscrowModal] = useState(false);
  const [escrowOrderId, setEscrowOrderId] = useState<string | undefined>(undefined);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const currentPagination = activeTab === "orders" ? orderPagination : requestPagination;
  const totalPages = currentPagination.total ? Math.ceil(currentPagination.total / limit) : 0;

  const fetchOrders = async (page: number) => {
    try {
      // Fetch only the authenticated user's orders
      const data = await getMyOrders(page, limit);
      setOrders(data.orders);
      setOrderPagination(data.pagination);
    } catch (error) {
      console.error("Failed to fetch orders:", error);
      toast.error("Failed to fetch orders.");
    }
  };

  const fetchRequests = async (page: number) => {
    try {
      const data = await getRequests(page, limit);
      setRequests(data.requests);
      setRequestPagination(data.pagination);
    } catch (error) {
      console.error("Failed to fetch requests:", error);
      toast.error("Failed to fetch requests.");
    }
  };

  useEffect(() => {
    fetchOrders(currentPage);
    fetchRequests(currentPage);
  }, []); // Fetch both on initial mount

  useEffect(() => {
    if (activeTab === "orders") {
      fetchOrders(currentPage);
    } else {
      fetchRequests(currentPage);
    }
  }, [currentPage, activeTab]);

  // Close overflow menu on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!openMenuId) return;
      const target = e.target as Node | null;
      if (menuRef.current && target && !menuRef.current.contains(target)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openMenuId]);

  const handleOrderDetails = (order: Order) => {
    setSelectedOrderData(order);
    setShowOrderDetails(true);
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleDeleteClick = (id: string | undefined) => {
    setItemToDelete(id);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      if (activeTab === 'orders') {
        await deleteOrder(itemToDelete);
        toast.success("Order deleted successfully!");
        fetchOrders(currentPage); // Re-fetch orders after deletion
      } else {
        await deleteRequest(itemToDelete);
        toast.success("Request deleted successfully!");
        fetchRequests(currentPage); // Re-fetch requests after deletion
      }
      setShowDeleteConfirm(false);
      setItemToDelete(undefined);
    } catch (error) {
      console.error(`Failed to delete ${activeTab === 'orders' ? 'order' : 'request'}:`, error);
      toast.error(`Failed to delete ${activeTab === 'orders' ? 'order' : 'request'}.`);
    }
  };

  const handleEditClick = (item: Order | Request) => {
    if (activeTab === 'orders') {
      setOrderToEdit(item as Order);
      setShowEditOrder(true);
    } else {
      setRequestToEdit(item as Request);
      setShowEditRequest(true);
    }
  };

  const handleOrderUpdated = () => {
    fetchOrders(currentPage); // Re-fetch orders after update
    setShowEditOrder(false);
    setOrderToEdit(null);
  };

  const handleRequestUpdated = () => {
    fetchRequests(currentPage);
    setShowEditRequest(false);
    setRequestToEdit(null);
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/10 to-gray-900">
      <div className="container mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="font-space-grotesk text-4xl font-bold text-white mb-2">My Dashboard</h1>
          <p className="text-gray-400 font-space-grotesk">
            Manage your posted buy and sell orders and view contact requests from interested users.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-4 mb-8">
          <button
            className={`px-6 py-3 rounded-lg font-space-grotesk font-semibold transition-all ${
              activeTab === "orders"
                ? "bg-purple-600 text-white shadow-lg"
                : "bg-gray-800/50 text-gray-400 hover:bg-gray-700/50"
            }`}
            onClick={() => setActiveTab("orders")}
          >
            My Orders ({orders.length})
          </button>
          <button
            className={`px-6 py-3 rounded-lg font-space-grotesk font-semibold transition-all ${
              activeTab === "requests"
                ? "bg-purple-600 text-white shadow-lg"
                : "bg-gray-800/50 text-gray-400 hover:bg-gray-700/50"
            }`}
            onClick={() => setActiveTab("requests")}
          >
            All Requests ({requests.length})
          </button>
        </div>

        {/* Content based on active tab */}
        {activeTab === "orders" ? (
          orders.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {orders.map((order, index) => {
                const oid = order.id ?? order._id ?? `${order.assetName}-${index}`;
                return (
                <motion.div
key={oid}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ y: -5 }}
                  className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6 hover:border-purple-500/40 transition-all duration-300"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${order.orderType === "I want to buy"
                            ? "bg-red-500/20 text-red-400 border border-red-500/30"
                            : "bg-green-500/20 text-green-400 border border-green-500/30"
                          }`}
                      >
                        {order.orderType === "I want to buy" ? "WANT TO BUY" : "WANT TO SELL"}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-green-400">{formatValuation(order.targetValuation)}</div>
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
                      <div className="text-sm text-gray-400 mb-1">Target Valuation:</div>
                      <div className="text-white font-semibold">{formatValuation(order.targetValuation)}</div>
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
                  <div className="relative flex items-center gap-2">
                    {/* Primary CTA */}
                    {order.contractAddress ? (
                      <Link
                        href={`/dashboard/deal/${oid}`}
                        className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-lg font-space-grotesk text-sm hover:from-emerald-500 hover:to-green-500 transition-all shadow"
                      >
                        View Deal
                      </Link>
                    ) : (
                      <motion.button
                        onClick={() => { setEscrowOrderId(order.id ?? order._id); setShowEscrowModal(true); }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="px-4 py-2 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded-lg font-space-grotesk text-sm hover:from-[#8B5EFE] hover:to-purple-500 transition-all shadow"
                      >
                        Finalize & Create Escrow
                      </motion.button>
                    )}

                    {/* Secondary: Details */}
                    <button
                      onClick={() => handleOrderDetails(order)}
                      className="px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800/60 border border-transparent hover:border-gray-700 rounded-md transition-colors flex items-center gap-2"
                    >
                      <FaEye className="text-xs" /> Details
                    </button>

                    {/* More menu */}
                    <div className="relative" ref={el => { if ((order.id ?? order._id) === openMenuId) menuRef.current = el; }}>
                      <button
onClick={() => setOpenMenuId(prev => prev === (order.id ?? order._id ?? null) ? null : (order.id ?? order._id ?? null))}
                        className="p-2 text-gray-300 hover:text-white hover:bg-gray-800/60 border border-transparent hover:border-gray-700 rounded-md transition"
                        aria-haspopup="menu"
aria-expanded={openMenuId === (order.id ?? order._id)}
                        aria-label="More actions"
                      >
                        <FaEllipsisV />
                      </button>
                      <AnimatePresence>
{openMenuId === (order.id ?? order._id) && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.98, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.98, y: -4 }}
                          transition={{ duration: 0.12, ease: 'easeOut' }}
                          role="menu"
                          className="absolute right-0 mt-2 w-40 rounded-md border border-gray-700 bg-gray-900/95 shadow-lg z-10"
                        >
                          <button
                            role="menuitem"
                            onClick={() => { handleEditClick(order); setOpenMenuId(null); }}
                            className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-gray-800/80 flex items-center gap-2"
                          >
                            <FaEdit className="text-xs" /> Edit
                          </button>
                          <button
                            role="menuitem"
onClick={() => { const delId = order.id ?? order._id; if (delId) handleDeleteClick(delId); setOpenMenuId(null); }}
                            className="w-full text-left px-3 py-2 text-sm text-red-300 hover:bg-red-900/20 flex items-center gap-2"
                          >
                            <FaTrash className="text-xs" /> Delete
                          </button>
                        </motion.div>
                      )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
                </motion.div>
              );
            })}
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
              <p className="text-center mb-6">You haven't created any orders yet.</p>
            </motion.div>
          )
        ) : requests.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {requests.map((request, index) => (
              <motion.div
                key={request._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6 hover:border-purple-500/40 transition-all duration-300"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${request.type === "buy"
                          ? "bg-red-500/20 text-red-400 border border-red-500/30"
                          : "bg-green-500/20 text-green-400 border border-green-500/30"
                        }`}
                    >
                      {request.type === "buy" ? "WANT TO BUY" : "WANT TO SELL"}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-green-400">{formatValuation(request.approxFDV)}</div>
                    <div className="text-sm text-gray-400">FDV</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                    {request.assetName?.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-space-grotesk font-semibold text-white text-lg">{request.assetName}</h3>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <div className="text-sm text-gray-400 mb-1">Description:</div>
                    <div className="text-white font-semibold">{request.description || 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-400 mb-1">Contact Method:</div>
                    <div className="text-white font-semibold">{request.contactMethod || 'N/A'}</div>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <div className="text-sm text-gray-400">{request.status}</div>
                  <div className="flex flex-wrap gap-2">
                    <motion.button
                      onClick={() => handleEditClick(request)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-4 py-2 bg-blue-600/50 border border-blue-500/30 text-white rounded-lg font-space-grotesk hover:bg-blue-700/50 transition-all flex gap-x-3 items-center"
                    >
                      <FaEdit className="text-sm mr-2" /> Edit
                    </motion.button>
                    <motion.button
onClick={() => handleDeleteClick(request._id)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-4 py-2 bg-red-600/50 border border-red-500/30 text-white rounded-lg font-space-grotesk hover:bg-red-700/50 transition-all flex gap-x-3 items-center"
                    >
                      <FaTrash className="text-sm mr-2" /> Delete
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
            <h3 className="font-space-grotesk text-xl font-semibold mb-2">No Requests Found</h3>
            <p className="text-center mb-6">You haven't created any requests yet.</p>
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
            disabled={!currentPagination.total || currentPage * limit >= currentPagination.total}
            onClick={() => handlePageChange(currentPage + 1)}
            className="px-4 py-2 bg-gray-800/50 border border-gray-600 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
          >
            Next
          </button>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showOrderDetails && selectedOrderData && (
          <OrderDetailsModal order={selectedOrderData} onClose={() => setShowOrderDetails(false)} />
        )}
        <DeleteConfirmationModal
          isOpen={showDeleteConfirm}
          onClose={() => setShowDeleteConfirm(false)}
          onConfirm={handleConfirmDelete}
          itemName={activeTab === 'orders' ? 'order' : 'request'}
        />
        {showEditOrder && orderToEdit && (
          <CreateOrderModal
            isOpen={showEditOrder}
            onClose={() => setShowEditOrder(false)}
            onOrderCreated={handleOrderUpdated}
            orderToEdit={orderToEdit}
          />
        )}
        {showEditRequest && requestToEdit && (
          <EditRequestModal
            isOpen={showEditRequest}
            onClose={() => setShowEditRequest(false)}
            onRequestUpdated={handleRequestUpdated}
            requestToEdit={requestToEdit}
          />
        )}
      </AnimatePresence>

      {showEscrowModal && (
        <EscrowCreationModal isOpen={showEscrowModal} onClose={() => setShowEscrowModal(false)} orderId={escrowOrderId} />
      )}
    </div>
  );
}
