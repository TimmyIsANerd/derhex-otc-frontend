import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { FaTimes, FaCheck } from 'react-icons/fa';
import { toast } from '@/components/ui/use-toast'; // Assuming this path
import { createOrder, updateOrder } from '@/services/orders'; // Assuming this path
import { z } from 'zod';

// Placeholder for FormData and masterSchema
const pricingSchema = z.object({
  targetValuation: z.number().optional(),
  sizeToOffer: z.number().optional(),
  approxFVD: z.number().optional(),
  minimalBid: z.number().optional(),
  isNegotiable: z.boolean().optional(),
}).refine(data => {
  // At least one pricing field must be present and positive
  return (data.targetValuation !== undefined && data.targetValuation > 0) ||
         (data.sizeToOffer !== undefined && data.sizeToOffer > 0) ||
         (data.approxFVD !== undefined && data.approxFVD > 0) ||
         (data.minimalBid !== undefined && data.minimalBid > 0);
}, {
  message: "At least one pricing field must be provided and be a positive number.",
  path: ["targetValuation"] // This error will be attached to targetValuation, but applies to the group
});


const masterSchema = z.object({
  orderType: z.enum(["I want to buy", "I want to sell"]),
  assetName: z.string().min(1, "Asset Name is required"),
  assetType: z.string().min(1, "Asset Type is required"),
  description: z.string().optional(),
  // Pricing fields - will be refined by the pricingSchema
  targetValuation: z.number().nullable().optional().transform(e => e === "" ? undefined : e), // Handle empty string from input
  sizeToOffer: z.number().nullable().optional().transform(e => e === "" ? undefined : e),
  approxFVD: z.number().nullable().optional().transform(e => e === "" ? undefined : e),
  minimalBid: z.number().nullable().optional().transform(e => e === "" ? undefined : e),
  isNegotiable: z.boolean().optional(),
  // Vesting
  vestingSchedule: z.string().optional(),
  // Reassignment
  reassignmentType: z.string().optional(),
  allowReassignment: z.boolean().optional(),
  // Contact
  contactMethod: z.enum(["in-platform messages", "telegram", "email", "whatsapp", "discord"]),
  contactInfo: z.string().optional(),
  additionalInformation: z.string().optional(),
}).superRefine((data, ctx) => {
  // Apply pricing validation only if any pricing field is present
  if (data.targetValuation !== undefined || data.sizeToOffer !== undefined || data.approxFVD !== undefined || data.minimalBid !== undefined) {
    const result = pricingSchema.safeParse(data);
    if (!result.success) {
      result.error.errors.forEach(err => ctx.addIssue(err));
    }
  }

  // Conditional validation for contactInfo
  if (data.contactMethod !== "in-platform messages" && !data.contactInfo) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Contact Info is required for the selected contact method.",
      path: ["contactInfo"],
    });
  }
});

type FormData = z.infer<typeof masterSchema>;

const defaultValues: FormData = {
  orderType: "I want to buy",
  assetName: "",
  assetType: "unlocked-asset",
  description: "",
  targetValuation: undefined,
  sizeToOffer: undefined,
  approxFVD: undefined,
  minimalBid: undefined,
  isNegotiable: false,
  vestingSchedule: "",
  reassignmentType: "",
  allowReassignment: false,
  contactMethod: "in-platform messages",
  contactInfo: "",
  additionalInformation: "",
};

interface CreateOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderCreated: () => void;
  orderToEdit?: any; // TODO: Define a proper type for orderToEdit
}

export const CreateOrderModal: React.FC<CreateOrderModalProps> = ({ isOpen, onClose, onOrderCreated, orderToEdit }) => {
  const [currentStep, setCurrentStep] = useState(1);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(masterSchema),
    defaultValues: defaultValues,
    mode: "onTouched", // Validate on blur
  });

  useEffect(() => {
    if (orderToEdit) {
      reset({
        ...defaultValues, // Start with defaults to ensure all fields are covered
        orderType: orderToEdit.orderType === "buy" ? "I want to buy" : "I want to sell",
        assetName: orderToEdit.assetName,
        assetType: orderToEdit.assetType,
        description: orderToEdit.description,
        targetValuation: orderToEdit.targetValuation,
        sizeToOffer: orderToEdit.sizeToOffer,
        approxFVD: orderToEdit.approxFVD,
        minimalBid: orderToEdit.minimalBid,
        isNegotiable: orderToEdit.isNegotiable,
        vestingSchedule: orderToEdit.vestingSchedule,
        reassignmentType: orderToEdit.reassignmentType,
        allowReassignment: orderToEdit.allowReassignment,
        contactMethod: orderToEdit.contactMethod || "in-platform messages", // Handle null from backend
        contactInfo: orderToEdit.contactInfo,
        additionalInformation: orderToEdit.additionalInformation,
      });
    } else {
      reset(defaultValues);
    }
    setCurrentStep(1); // Reset to first step when modal opens or orderToEdit changes
  }, [orderToEdit, reset]);

  const watchedContactMethod = watch("contactMethod");

  const nextStep = async () => {
    let isValid = false;
    if (currentStep === 1) {
      isValid = await trigger(["orderType", "assetName", "assetType", "description"]);
    } else if (currentStep === 2) {
      isValid = await trigger(["targetValuation", "sizeToOffer", "approxFVD", "minimalBid", "isNegotiable"]);
    } else if (currentStep === 3) {
      isValid = await trigger(["vestingSchedule"]);
    }

    if (isValid) {
      if (currentStep < 4) {
        setCurrentStep(currentStep + 1);
        return;
      }
    } else {
      toast({
        title: "Error!",
        description: "Please fill in all required fields correctly.",
        variant: "destructive",
      });
    }
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const onSubmit = async (data: FormData) => {
    try {
      const orderData = {
        ...data,
        orderType: data.orderType === "I want to buy" ? "buy" : "sell",
        status: 'pending',
        contactMethod: data.contactMethod === "in-platform messages" ? null : data.contactMethod,
      };

      if (orderToEdit && orderToEdit.id) {
        await updateOrder(orderToEdit.id, orderData);
        toast({
          title: "Success!",
          description: "Order updated successfully!",
          variant: "default",
        });
      } else {
        await createOrder(orderData);
        toast({
          title: "Success!",
          description: "Order created successfully!",
          variant: "default",
        });
      }
      onClose();
      onOrderCreated();
    } catch (error) {
      console.error("Failed to save order:", error);
      toast({
        title: "Error!",
        description: "Failed to save order. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Define steps array inside the component to react to currentStep changes
  const steps = [
    { number: 1, title: "Basic Info", completed: currentStep > 1 },
    { number: 2, title: "Pricing", completed: currentStep > 2 },
    { number: 3, title: "Vesting", completed: currentStep > 3 },
    { number: 4, title: "Options", completed: currentStep > 4 },
  ];

  if (!isOpen) return null; // Render nothing if modal is not open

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
            <h2 className="font-space-grotesk text-2xl font-bold text-white">{orderToEdit ? "Edit Order" : "Create New Order"}</h2>
            <p className="text-gray-400 font-space-grotesk">
              {currentStep === 1 && "Basic Information - Step 1 of 4"}
              {currentStep === 2 && "Pricing & Size - Step 2 of 4"}
              {currentStep === 3 && "Vesting (Optional) - Step 3 of 4"}
              {currentStep === 4 && "Additional Options - Step 4 of 4"}
            </p>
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

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          {steps.map((step, index) => (
            <div key={step.number} className="flex items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                  step.completed
                    ? "bg-green-500 text-white"
                    : currentStep === step.number
                      ? "bg-[#7B4EEE] text-white"
                      : "bg-gray-700 text-gray-400"
                }`}
              >
                {step.completed ? <FaCheck /> : step.number}
              </div>
              <div className="ml-2 mr-4">
                <div
                  className={`text-sm font-space-grotesk ${
                    currentStep === step.number ? "text-white" : "text-gray-400"
                  }`}
                >
                  {step.title}
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className={`w-12 h-0.5 mx-2 ${step.completed ? "bg-green-500" : "bg-gray-700"}`} />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-8">
            {currentStep === 1 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div>
                  <label className="block text-white font-space-grotesk mb-2">Order Type *</label>
                  <select
                    {...register("orderType")}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
                  >
                    <option>I want to buy</option>
                    <option>I want to sell</option>
                  </select>
                  {errors.orderType && <p className="text-red-500 text-sm mt-1">{errors.orderType.message}</p>}
                </div>
                <div>
                  <label className="block text-white font-space-grotesk mb-2">Asset Name *</label>
                  <input
                    {...register("assetName")}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
                    placeholder="e.g., Starknet"
                  />
                  {errors.assetName && <p className="text-red-500 text-sm mt-1">{errors.assetName.message}</p>}
                </div>
                <div>
                  <label className="block text-white font-space-grotesk mb-2">Asset Type *</label>
                  <select
                    {...register("assetType")}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
                  >
                    <option value="unlocked-asset">Unlocked Tokens</option>
                  </select>
                  {errors.assetType && <p className="text-red-500 text-sm mt-1">{errors.assetType.message}</p>}
                </div>
                <div>
                  <label className="block text-white font-space-grotesk mb-2">Description</label>
                  <textarea
                    {...register("description")}
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk resize-none"
                    placeholder="Provide a brief description of the asset..."
                  />
                  {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>}
                </div>
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="text-sm text-gray-400 mb-4">At least one pricing field is required</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white font-space-grotesk mb-2">Target Valuation ($)</label>
                    <input
                      type="number"
                      {...register("targetValuation", { valueAsNumber: true })}
                      onKeyDown={(e) => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      placeholder="25.50"
                    />
                    {errors.targetValuation && <p className="text-red-500 text-sm mt-1">{errors.targetValuation.message}</p>}
                  </div>
                  <div>
                    <label className="block text-white font-space-grotesk mb-2">Size to Offer</label>
                    <input
                      type="number"
                      {...register("sizeToOffer", { valueAsNumber: true })}
                      onKeyDown={(e) => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      placeholder="100"
                    />
                    {errors.sizeToOffer && <p className="text-red-500 text-sm mt-1">{errors.sizeToOffer.message}</p>}
                  </div>
                  <div>
                    <label className="block text-white font-space-grotesk mb-2">Approximate FDV ($)</label>
                    <input
                      type="number"
                      {...register("approxFVD", { valueAsNumber: true })}
                      onKeyDown={(e) => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      placeholder="1000000"
                    />
                    {errors.approxFVD && <p className="text-red-500 text-sm mt-1">{errors.approxFVD.message}</p>}
                  </div>
                  <div>
                    <label className="block text-white font-space-grotesk mb-2">Minimal Bid</label>
                    <input
                      type="number"
                      {...register("minimalBid", { valueAsNumber: true })}
                      onKeyDown={(e) => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      placeholder="1000"
                    />
                    {errors.minimalBid && <p className="text-red-500 text-sm mt-1">{errors.minimalBid.message}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="isNegotiable"
                    {...register("isNegotiable")}
                    className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                  />
                  <label htmlFor="isNegotiable" className="text-white font-space-grotesk">
                    Valuation is negotiable
                  </label>
                </div>
                {(errors.targetValuation || errors.sizeToOffer || errors.minimalBid || errors.approxFVD) && (
                  <p className="text-red-500 text-sm mt-1">{errors.targetValuation?.message || errors.sizeToOffer?.message || errors.minimalBid?.message || errors.approxFVD?.message}</p>
                )}
              </motion.div>
            )}

            {currentStep === 3 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="text-sm text-gray-400 mb-4">VESTING (OPTIONAL)</div>
                <div>
                  <label className="block text-white font-space-grotesk mb-2">Vesting Schedule</label>
                  <textarea
                    {...register("vestingSchedule")}
                    rows={4}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk resize-none"
                    placeholder="Describe the vesting schedule..."
                  />
                  {errors.vestingSchedule && <p className="text-red-500 text-sm mt-1">{errors.vestingSchedule.message}</p>}
                </div>
              </motion.div>
            )}

            {currentStep === 4 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="text-sm text-gray-400 mb-4">REASSIGNMENT OPTIONS</div>
                <div>
                  <label className="block text-white font-space-grotesk mb-2">Reassignment Type</label>
                  <select
                    {...register("reassignmentType")}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
                  >
                    <option value="">Select reassignment type</option>
                    <option>Full Transfer</option>
                    <option>Partial Transfer</option>
                  </select>
                  {errors.reassignmentType && <p className="text-red-500 text-sm mt-1">{errors.reassignmentType.message}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="allowReassignment"
                    {...register("allowReassignment")}
                    className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                  />
                  <label htmlFor="allowReassignment" className="text-white font-space-grotesk">
                    Allow reassignment
                  </label>
                </div>

                <div className="text-sm text-gray-400 mb-4 mt-8">CONTACT PREFERENCES</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white font-space-grotesk mb-2">Preferred Contact Method</label>
                    <select
                      {...register("contactMethod")}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
                    >
                      <option value="in-platform messages">In-Platform Messages</option>
                      <option value="telegram">Telegram</option>
                      <option value="email">Email</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="discord">Discord</option>
                    </select>
                    {errors.contactMethod && <p className="text-red-500 text-sm mt-1">{errors.contactMethod.message}</p>}
                  </div>
                  <div>
                    <label className="block text-white font-space-grotesk mb-2">Contact Info</label>
                    <input
                      type="text"
                      {...register("contactInfo")}
                      disabled={watchedContactMethod === "in-platform messages"}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
                      placeholder="@username, email, or phone"
                    />
                    {errors.contactInfo && <p className="text-red-500 text-sm mt-1">{errors.contactInfo.message}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-white font-space-grotesk mb-2">Additional Information</label>
                  <textarea
                    {...register("additionalInformation")}
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk resize-none"
                    placeholder="Add any additional details..."
                  />
                  {errors.additionalInformation && <p className="text-red-500 text-sm mt-1">{errors.additionalInformation.message}</p>}
                </div>
              </motion.div>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex justify-between">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="px-6 py-3 bg-gray-800/50 border border-gray-600 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
            >
              Cancel
            </motion.button>

            <div className="flex gap-3">
              {currentStep > 1 && (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={prevStep}
                  className="px-6 py-3 bg-gray-800/50 border border-gray-600 text-white rounded-lg font-space-grotesk hover:bg-gray-700/50 transition-all"
                >
                  Previous
                </motion.button>
              )}

              <motion.button
                type={currentStep === 4 ? "submit" : "button"}
                whileHover={{
                  scale: 1.02,
                  boxShadow: "0 0 25px rgba(123, 78, 238, 0.4)",
                }}
                whileTap={{ scale: 0.98 }}
                onClick={(e) => {
                  if (currentStep < 4) {
                    e.preventDefault();
                    nextStep();
                  }
                }}
                className="px-6 py-3 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded-lg font-space-grotesk font-semibold hover:from-[#8B5EFE] hover:to-purple-500 transition-all shadow-lg"
              >
                {currentStep === 4 ? (orderToEdit ? "Update Order" : "Create Order") : "Next"}
              </motion.button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};