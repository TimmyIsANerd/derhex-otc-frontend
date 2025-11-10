"use client"

import { motion } from "framer-motion"
import { FaTimes } from "react-icons/fa"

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

interface OrderDetailsModalProps {
  order: Order
  onClose: () => void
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

export default function OrderDetailsModal({ order, onClose }: OrderDetailsModalProps) {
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
        className="bg-gray-900/95 backdrop-blur-xl border border-purple-500/30 rounded-2xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="font-space-grotesk text-2xl font-bold text-white">Order Details</h2>
            <p className="text-gray-400 font-space-grotesk">Complete information about this order.</p>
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

        {/* Order Header */}
        <div className="flex justify-between items-start mb-8">
          <div className="flex items-center gap-4">
            <span
              className={`px-3 py-1 rounded-full text-sm font-semibold ${
                order.orderType === "I want to buy"
                  ? "bg-red-500/20 text-red-400 border border-red-500/30"
                  : "bg-green-500/20 text-green-400 border border-green-500/30"
              }`}
            >
              {order.orderType === "I want to buy" ? "WANT TO BUY" : "WANT TO SELL"}
            </span>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                {order.assetName?.charAt(0)}
              </div>
              <h3 className="font-space-grotesk font-semibold text-white text-xl">{order.assetName}</h3>
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-green-400">{formatValuation(order.targetValuation)}</div>
          </div>
        </div>

        <div className="text-sm text-gray-400 mb-6">
          Created by {truncateString(order.creator) || 'Unknown'} • {formatDate(order.date)}
        </div>

        {/* Pricing Information */}
        <div className="mb-8">
          <h4 className="font-space-grotesk font-semibold text-white text-lg mb-4">Pricing Information</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-800/30 rounded-lg p-4">
              <div className="text-sm text-gray-400 mb-1">Target Valuation</div>
              <div className="text-white font-semibold text-lg">{formatValuation(order.targetValuation)}</div>
            </div>
            <div className="bg-gray-800/30 rounded-lg p-4">
              <div className="text-sm text-gray-400 mb-1">Size to Offer</div>
              <div className="text-white font-semibold text-lg">{formatValuation(order.sizeToOffer)}</div>
            </div>
            <div className="bg-gray-800/30 rounded-lg p-4">
              <div className="text-sm text-gray-400 mb-1">Minimal Bid</div>
              <div className="text-white font-semibold text-lg">{formatValuation(order.minimalBid)}</div>
            </div>
            <div className="bg-gray-800/30 rounded-lg p-4">
              <div className="text-sm text-gray-400 mb-1">Approximate FDV</div>
              <div className="text-white font-semibold text-lg">{formatValuation(order.approxFVD)}</div>
            </div>
            <div className="bg-gray-800/30 rounded-lg p-4">
              <div className="text-sm text-gray-400 mb-1">Negotiable</div>
              <div className="text-white font-semibold text-lg">{order.isNegotiable ? 'Yes' : 'No'}</div>
            </div>
          </div>
        </div>

        {/* Description */}
        {order.description && (
          <div className="mb-8">
            <h4 className="font-space-grotesk font-semibold text-white text-lg mb-4">Description</h4>
            <div className="bg-gray-800/30 rounded-lg p-4">
              <div className="text-white">{order.description}</div>
            </div>
          </div>
        )}

        {/* Vesting Information */}
        <div className="mb-8">
          <h4 className="font-space-grotesk font-semibold text-white text-lg mb-4">Vesting Information</h4>
          <div className="bg-gray-800/30 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-1">Vesting Schedule</div>
            <div className="text-white">{order.vestingSchedule || 'N/A'}</div>
          </div>
        </div>

        {/* Terms & Conditions */}
        <div className="mb-8">
          <h4 className="font-space-grotesk font-semibold text-white text-lg mb-4">Terms & Conditions</h4>
          <div className="bg-gray-800/30 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-1">Reassignment Allowed</div>
            <div className="text-white">{order.allowReassignment ? 'Yes' : 'No'}</div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="mb-8">
          <h4 className="font-space-grotesk font-semibold text-white text-lg mb-4">Contact Information</h4>
          <div className="bg-gray-800/30 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-1">Preferred Contact Method</div>
            <div className="text-white">{order.contactMethod || 'N/A'}</div>
          </div>
          {order.contactInfo && (
            <div className="bg-gray-800/30 rounded-lg p-4 mt-4">
              <div className="text-sm text-gray-400 mb-1">Contact Info</div>
              <div className="text-white">{order.contactInfo}</div>
            </div>
          )}
        </div>

        {/* Additional Information */}
        <div className="mb-8">
          <h4 className="font-space-grotesk font-semibold text-white text-lg mb-4">Additional Information</h4>
          <div className="bg-gray-800/30 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-1">Details</div>
            <div className="text-white">{order.additionalInformation || 'N/A'}</div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}