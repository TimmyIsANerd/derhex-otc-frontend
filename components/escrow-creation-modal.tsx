"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { toastTx } from "@/lib/toastTx";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useChainId, useSwitchChain } from "wagmi";
import { getFactoryAddress } from "@/lib/addresses";
import factory from "@/abis/OTCDealFactory.json";
import { parseUnits, zeroAddress, isAddress, decodeEventLog, createPublicClient, http } from "viem";
import { updateOrder } from "@/services/orders";

const vestingSchema = z.object({
  totalAmount: z.string().optional(),
  startDate: z.string().optional(),
  durationSeconds: z.string().optional(),
  cliffSeconds: z.string().optional(),
});

const schema = z
  .object({
    counterparty: z
      .string()
      .min(1, "Counterparty address is required")
      .refine((v) => isAddress(v as `0x${string}`), "Invalid counterparty address"),
    sellToken: z
      .string()
      .min(1, "Sell token address is required")
      .refine((v) => isAddress(v as `0x${string}`), "Invalid sell token address"),
    sellAmount: z
      .string()
      .min(1, "Sell amount is required")
      .refine((v) => !isNaN(Number(v)) && Number(v) > 0, "Sell amount must be a positive number"),
    buyToken: z
      .string()
      .min(1, "Buy token address is required")
      .refine((v) => isAddress(v as `0x${string}`), "Invalid buy token address"),
    buyAmount: z
      .string()
      .min(1, "Buy amount is required")
      .refine((v) => !isNaN(Number(v)) && Number(v) > 0, "Buy amount must be a positive number"),
    releaseDate: z
      .string()
      .optional()
      .refine(
        (v) => !v || (new Date(v).toString() !== "Invalid Date" && new Date(v).getTime() > Date.now()),
        "Release date must be a valid future date"
      ),
    stakingContract: z
      .string()
      .optional()
      .refine((v) => !v || isAddress(v as `0x${string}`), "Invalid staking contract address"),
    stakingRequirement: z
      .string()
      .optional()
      .refine((v) => !v || (!isNaN(Number(v)) && Number(v) >= 0), "Staking requirement must be >= 0"),
    vesting: vestingSchema.optional(),
  })
  .superRefine((data, ctx) => {
    const v = data.vesting;
    const hasAnyVesting = !!(v && (v.totalAmount || v.durationSeconds || v.startDate || v.cliffSeconds));
    if (hasAnyVesting) {
      // totalAmount > 0
      if (!v?.totalAmount || isNaN(Number(v.totalAmount)) || Number(v.totalAmount) <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["vesting", "totalAmount"],
          message: "Vesting total amount must be > 0",
        });
      }
      // durationSeconds > 0
      if (!v?.durationSeconds || isNaN(Number(v.durationSeconds)) || Number(v.durationSeconds) <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["vesting", "durationSeconds"],
          message: "Vesting duration must be > 0",
        });
      }
      // startDate valid and in future or present
      if (!v?.startDate || new Date(v.startDate).toString() === "Invalid Date") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["vesting", "startDate"],
          message: "Vesting start date is required and must be valid",
        });
      }
      // cliffSeconds >= 0 and <= duration
      if (
        v?.cliffSeconds !== undefined &&
        (isNaN(Number(v.cliffSeconds)) || Number(v.cliffSeconds) < 0)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["vesting", "cliffSeconds"],
          message: "Vesting cliff must be >= 0",
        });
      }
      if (
        v?.cliffSeconds !== undefined &&
        v?.durationSeconds !== undefined &&
        !isNaN(Number(v.cliffSeconds)) &&
        !isNaN(Number(v.durationSeconds)) &&
        Number(v.cliffSeconds) > Number(v.durationSeconds)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["vesting", "cliffSeconds"],
          message: "Vesting cliff cannot exceed duration",
        });
      }
    }
    // If staking requirement is set (> 0), staking contract must be provided
    if (data.stakingRequirement && !isNaN(Number(data.stakingRequirement)) && Number(data.stakingRequirement) > 0) {
      if (!data.stakingContract || data.stakingContract.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stakingContract"],
          message: "Provide a staking contract address when setting a staking requirement",
        });
      }
    }
  });

type FormData = z.infer<typeof schema>;

interface EscrowCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId?: string;
}

export default function EscrowCreationModal({ isOpen, onClose, orderId }: EscrowCreationModalProps) {
  const [step, setStep] = useState(1);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const { address } = useAccount();
  const chainId = useChainId();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync, data: hash, isPending, error: writeError } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed, data: receipt } = useWaitForTransactionReceipt({ hash });

  const { register, handleSubmit, formState: { errors, isValid }, watch, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      vesting: {},
    }
  });

  // Admin-managed flow: disable user-initiated escrow creation (render-only; do not early-return before hooks)
  const ADMIN_MANAGED = true;

  const totalSteps = advancedOpen ? 3 : 1;

  const onSubmit = async (data: FormData) => {
    if (!address) {
      toast.error("Connect wallet", { description: "Please connect your wallet to proceed." });
      return;
    }

    // Resolve factory address for current chain
    const factoryAddress = getFactoryAddress(chainId)
    if (!factoryAddress) {
      toast.error("Unsupported chain", { description: `No OTC factory configured for chainId ${chainId}.` })
      return;
    }

    // Sanity warnings (non-blocking)
    if (data.counterparty.toLowerCase() === address.toLowerCase()) {
      toast("Heads up", { description: "Counterparty is the same as your address." });
    }
    if (data.sellToken.toLowerCase() === data.buyToken.toLowerCase()) {
      toast("Heads up", { description: "Sell and Buy token are identical." });
    }

    try {
      const sellAmount = parseUnits(data.sellAmount, 18);
      const buyAmount = parseUnits(data.buyAmount, 18);
      const stakingReq = data.stakingRequirement ? BigInt(data.stakingRequirement) : 0n;
      const releaseDate = data.releaseDate ? BigInt(Math.floor(new Date(data.releaseDate).getTime() / 1000)) : 0n;

      const vestingActive = !!(data.vesting?.durationSeconds && data.vesting?.totalAmount);
      // Prepare vesting arguments - ensure cliff fits in uint224
      const cliffValue = vestingActive ? BigInt(data.vesting!.cliffSeconds || "0") : 0n;
      const maxUint224 = (2n ** 224n) - 1n;
      
      if (cliffValue > maxUint224) {
        toast.error("Invalid cliff period", { description: "Cliff period is too large for the smart contract" });
        return;
      }

      const vesting = {
        totalAmount: vestingActive ? BigInt(data.vesting!.totalAmount!) : 0n,
        startDate: vestingActive && data.vesting?.startDate ? BigInt(Math.floor(new Date(data.vesting.startDate).getTime() / 1000)) : 0n,
        duration: vestingActive ? BigInt(data.vesting!.durationSeconds!) : 0n,
        cliff: cliffValue,
      } as const;

      const seller = address; // creator is seller by default
      const buyer = data.counterparty as `0x${string}`;
      const sellToken = data.sellToken as `0x${string}`;
      const buyToken = data.buyToken as `0x${string}`;
      const stakingContract = (data.stakingContract && data.stakingContract.length > 0 ? data.stakingContract : zeroAddress) as `0x${string}`;

      const adminAddress = address; // admin wallet creates and becomes the deal admin

      // Estimate gas precisely and add a small safety buffer
      let gasLimit: bigint;
      try {
        const rpc = chainId === 11155931
          ? 'https://testnet.riselabs.xyz'
          : chainId === 97
            ? 'https://bsc-testnet-rpc.publicnode.com'
            : undefined
        if (!rpc) throw new Error('Unsupported chain for estimation')
        const publicClient = createPublicClient({ transport: http(rpc) });
        const estimated = await publicClient.estimateContractGas({
          account: address as `0x${string}`,
          address: factoryAddress,
          abi: (factory as any).abi,
          functionName: "createDeal",
          args: [
            seller,
            buyer,
            sellToken,
            sellAmount,
            buyToken,
            buyAmount,
            stakingContract,
            stakingReq,
            releaseDate,
            vesting,
            adminAddress,
          ],
        });
        // +25% buffer, no artificial low cap (prevents OOG in constructor)
        gasLimit = (estimated * 125n) / 100n;
      } catch {
        // fallback if estimation fails
        gasLimit = 1_600_000n;
      }

      const txHash = await toastTx(
        writeContractAsync({
          abi: (factory as any).abi,
          address: factoryAddress,
          functionName: "createDeal",
          args: [
            seller,
            buyer,
            sellToken,
            sellAmount,
            buyToken,
            buyAmount,
            stakingContract,
            stakingReq,
            releaseDate,
            vesting,
            adminAddress,
          ],
          gas: gasLimit,
        }),
        {
          pending: "Submitting transaction...",
          success: (hash: any) => `Transaction submitted: ${hash}`,
          error: "Transaction failed",
        }
      );
    } catch (e: any) {
      console.error(e);
      toast.error("Transaction failed", { description: e?.shortMessage || e?.message || "Check console for details" });
    }
  };

  // Show success info and persist on backend once confirmed: extract DealCreated(dealAddress)
  useEffect(() => {
    if (!isConfirmed || !receipt) return;
    try {
      const logs = receipt.logs || [];
      for (const log of logs) {
        try {
          const decoded = decodeEventLog({ abi: (factory as any).abi, data: log.data, topics: log.topics });
                  if (decoded.eventName === "DealCreated") {
            const dealAddress = decoded.args?.dealAddress as string;
            const explorer = chainId === 97
              ? `https://testnet.bscscan.com/address/${dealAddress}`
              : `https://explorer.testnet.riselabs.xyz/address/${dealAddress}`
            toast.success("Deal created", {
              description: `Address: ${dealAddress}\nExplorer: ${explorer}`,
            });
            (async () => {
              try {
                if (orderId) {
                  await updateOrder(orderId, {
                    contractAddress: dealAddress,
                    onChainStatus: "CREATED",
                    sellerAddress: seller,
                    buyerAddress: buyer,
                  });
                }
              } catch (err) {
                console.error("Failed to update order with contractAddress:", err);
              }
            })();
            break;
          }
        } catch {}
      }
    } catch {}
  }, [isConfirmed, receipt, orderId]);

  return isOpen ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <motion.div
        onClick={e => e.stopPropagation()}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-2xl rounded-2xl border border-purple-500/30 bg-gray-900/95 p-6 text-white"
      >
        {ADMIN_MANAGED ? (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-space-grotesk text-2xl">Escrow Creation Managed by Admin</h2>
            </div>
            <div className="space-y-4 text-sm text-gray-300">
              <p>
                Escrow creation is now handled by an assigned Derhex Admin. After you click
                <span className="mx-1 inline-block rounded bg-gray-800 px-1.5 py-0.5 text-white">Contact</span>
                on an order, all admins are notified. The first admin to accept will create the on-chain escrow and guide both parties.
              </p>
              <p>
                You’ll receive Telegram updates when the escrow is created and when deposits or approvals are required.
              </p>
            </div>
            <div className="mt-6 flex justify-end">
              <button onClick={onClose} className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold hover:bg-purple-500">Close</button>
            </div>
          </div>
        ) : (
        <>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-space-grotesk text-2xl">Finalize & Create Escrow</h2>
          <span className="text-sm text-gray-400">Step {step} of {totalSteps}</span>
        </div>
        <div className="mb-4 flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={advancedOpen}
              onChange={() => setAdvancedOpen((v) => !v)}
              className="h-4 w-4 rounded border-gray-600 bg-gray-800/50"
            />
            Enable advanced conditions (release date, staking, vesting)
          </label>
          {!isValid && (
            <span className="text-xs text-red-400">Fix form errors to continue</span>
          )}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-gray-300">Counterparty Address</label>
                <input {...register("counterparty")} className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" placeholder="0x..." />
                {errors.counterparty && <p className="mt-1 text-sm text-red-400">{errors.counterparty.message}</p>}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm text-gray-300">Sell Token</label>
                  <input {...register("sellToken")} className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" placeholder="0x..." />
                  {errors.sellToken && <p className="mt-1 text-sm text-red-400">{errors.sellToken.message}</p>}
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-300">Sell Amount</label>
                  <input {...register("sellAmount")} className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" placeholder="1000" />
                  {errors.sellAmount && <p className="mt-1 text-sm text-red-400">{errors.sellAmount.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm text-gray-300">Buy Token</label>
                  <input {...register("buyToken")} className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" placeholder="0x..." />
                  {errors.buyToken && <p className="mt-1 text-sm text-red-400">{errors.buyToken.message}</p>}
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-300">Buy Amount</label>
                  <input {...register("buyAmount")} className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" placeholder="2000" />
                  {errors.buyAmount && <p className="mt-1 text-sm text-red-400">{errors.buyAmount.message}</p>}
                </div>
              </div>
            </div>
          )}

          {advancedOpen && step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-gray-300">Release Date (optional)</label>
                <input {...register("releaseDate")} type="datetime-local" className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" />
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm text-gray-300">Staking Contract (optional)</label>
                  <input {...register("stakingContract")} className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" placeholder="0x..." />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-300">Staking Requirement (optional)</label>
                  <input {...register("stakingRequirement")} className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" placeholder="0" />
                </div>
              </div>
            </div>
          )}

          {advancedOpen && step === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-gray-300">Vesting (optional)</p>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm text-gray-300">Total Amount</label>
                  <input {...register("vesting.totalAmount")} className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" placeholder="100" />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-300">Start Date</label>
                  <input {...register("vesting.startDate")} type="datetime-local" className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-300">Duration (seconds)</label>
                  <input {...register("vesting.durationSeconds")} className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" placeholder="0" />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-300">Cliff (seconds)</label>
                  <input {...register("vesting.cliffSeconds")} className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500" placeholder="0" />
                </div>
              </div>
              <div className="rounded-lg border border-gray-700 bg-gray-800/50 p-4 text-sm text-gray-300">
                <p>Review your inputs and click Finish to proceed. You’ll confirm the transaction in your wallet in a later step.</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <button type="button" onClick={onClose} className="rounded-lg border border-gray-600 bg-gray-800/50 px-4 py-2 text-sm">Cancel</button>
            <div className="space-x-2">
              {advancedOpen && step > 1 && (
                <button type="button" onClick={() => setStep(s => s - 1)} className="rounded-lg border border-gray-600 bg-gray-800/50 px-4 py-2 text-sm">Back</button>
              )}
              {advancedOpen && step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep(s => s + 1)}
                  disabled={!isValid}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold hover:bg-purple-500 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!isValid || isPending || isConfirming}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold hover:bg-purple-500 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isPending || isConfirming ? "Processing..." : "Finish"}
                </button>
              )}
            </div>
          </div>
        </form>
        </>
        )}
      </motion.div>
    </div>
  ) : null;
}

