"use client"
import { motion } from "framer-motion";
import { FaTimes, FaTelegram, FaWhatsapp, FaEnvelope, FaDiscord } from "react-icons/fa";
import { toast } from "sonner";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sendContactMessage } from "@/services/bot"; // New service function
import axios from "axios";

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

interface ContactOrderOwnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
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

// Zod schema for form validation
const contactFormSchema = z.object({
  message: z.string().min(10, "Message must be at least 10 characters.").max(500, "Message cannot exceed 500 characters."),
  contactInfo: z.string().min(10, "Contact information is required and must be at least 10 characters.").max(200, "Contact information cannot exceed 200 characters."),
  fdv: z.preprocess(
    (val) => (val === "" ? undefined : Number(val)),
    z.number().optional().refine((val) => val === undefined || val > 0, {
      message: "FDV must be a positive number.",
    })
  ),
  amount: z.preprocess(
    (val) => (val === "" ? undefined : Number(val)),
    z.number().optional().refine((val) => val === undefined || val > 0, {
      message: "Amount must be a positive number.",
    })
  ),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

export default function ContactOrderOwnerModal({
  isOpen,
  onClose,
  order,
}: ContactOrderOwnerModalProps) {
  if (!isOpen || !order) return null;

  const { register, handleSubmit, formState: { errors }, reset } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      message: "Hi, I'm interested in your order. Let's discuss...",
      contactInfo: "Email: your.email@example.com Telegram: @yourusername Phone: +1234567890",
      fdv: undefined,
      amount: undefined,
    },
  });

  const handleSendContactRequest = async (data: ContactFormValues) => {
    if (!order || !order.creator) {
      toast.error("Order creator information is missing.", {
        description: "Error!",
      });
      return;
    }

    try {
      // New flow: notify Admins instead of order owner
      await axios.post(`${process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:1340"}/api/v1/contacts`, {
        orderId: order.id,
        contactInfo: data.contactInfo,
        message: data.message,
      });
      toast.success("Contact request sent successfully!", {
        description: "Success!",
      });
      reset(); // Clear form fields
      onClose();
    } catch (error: any) {
      console.error("Failed to send contact request:", error);
      const errorMessage = error.response?.data?.message || "Failed to send contact request. Please try again.";
      toast.error(errorMessage, {
        description: "Error!",
      });
    }
  };

  const getContactIcon = (method: string | null | undefined) => {
    switch (method) {
      case "telegram":
        return <FaTelegram className="text-blue-400" />;
      case "whatsapp":
        return <FaWhatsapp className="text-green-400" />;
      case "email":
        return <FaEnvelope className="text-red-400" />;
      case "discord":
        return <FaDiscord className="text-purple-400" />;
      default:
        return null;
    }
  };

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
        className="bg-gray-900/95 backdrop-blur-xl border border-purple-500/30 rounded-2xl p-8 w-full max-w-md max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-space-grotesk text-2xl font-bold text-white">Contact Order Owner</h2>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <FaTimes />
          </motion.button>
        </div>

        <p className="text-gray-300 font-space-grotesk mb-6">
          Send a message to express your interest in this order.
        </p>

        {/* Info box to set user expectations */}
        <div className="mb-6 rounded-lg border border-purple-500/30 bg-purple-500/10 p-4 text-sm text-purple-200 font-space-grotesk">
          <p className="mb-2 font-semibold">Heads up</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>This is an initial contact. No funds are moved yet.</li>
            <li>You’ll be able to finalize and create a secure escrow once both parties agree to terms.</li>
            <li>Escrow supports optional time-lock and vesting schedules, and a small platform fee may apply.</li>
          </ul>
        </div>

        {/* Order Details */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 mb-6">
          <div className="flex justify-between items-center mb-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${order.orderType === "buy"
                  ? "bg-red-500/20 text-red-400 border border-red-500/30"
                  : "bg-green-500/20 text-green-400 border border-green-500/30"
                }`}
            >
              {order.orderType === "buy" ? "WANT TO BUY" : "WANT TO SELL"}
            </span>
            <div className="text-lg font-bold text-green-400">${formatValuation(order.targetValuation)}</div>
          </div>
          <h3 className="font-space-grotesk font-semibold text-white text-lg">{order.assetName}</h3>
          <p className="text-gray-400 text-sm">by {truncateString(order.creator, 15) || 'Unknown User'}</p>
        </div>

        {/* Message Field */}
        <form onSubmit={handleSubmit(handleSendContactRequest)}>
          <div className="mb-6">
            <label className="block text-white font-space-grotesk mb-2">Message *</label>
            <textarea
              {...register("message")}
              rows={4}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk resize-none"
            />
            {errors.message && <p className="text-red-500 text-sm mt-1">{errors.message.message}</p>}
          </div>

          {/* Contact Information Field */}
          <div className="mb-6">
            <label className="block text-white font-space-grotesk mb-2">Your Contact Information *</label>
            <textarea
              {...register("contactInfo")}
              rows={2}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk resize-none"
            />
            {errors.contactInfo && <p className="text-red-500 text-sm mt-1">{errors.contactInfo.message}</p>}
            <p className="text-gray-400 text-sm mt-2">Please provide your preferred contact method so the order owner can reach you.</p>
          </div>

          {/* FDV and Amount Fields */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div>
              <label className="block text-white font-space-grotesk mb-2">FDV (Optional)</label>
              <input
                type="number"
                {...register("fdv")}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                placeholder="25.50"
              />
              {errors.fdv && <p className="text-red-500 text-sm mt-1">{errors.fdv.message}</p>}
            </div>
            <div>
              <label className="block text-white font-space-grotesk mb-2">Amount (Optional)</label>
              <input
                type="number"
                {...register("amount")}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                placeholder="100"
              />
              {errors.amount && <p className="text-red-500 text-sm mt-1">{errors.amount.message}</p>}
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="px-6 py-3 bg-gray-800/50 border border-gray-600 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
            >
              Cancel
            </motion.button>
            <motion.button
              type="submit" // Changed to submit
              whileHover={{
                scale: 1.02,
                boxShadow: "0 0 25px rgba(123, 78, 238, 0.4)",
              }}
              whileTap={{ scale: 0.98 }}
              className="px-6 py-3 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded-lg font-space-grotesk font-semibold hover:from-[#8B5EFE] hover:to-purple-500 transition-all shadow-lg"
            >
              Send Contact Request
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}