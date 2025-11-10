"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { getOrderById } from "@/services/orders";
import { resolveDealByOrderId } from "@/services/deals";
import dealAbi from "@/abis/OTCDeal.json";
import erc20Abi from "@/abis/ERC20.json";
import { useReadContract, useReadContracts, useWriteContract, useWaitForTransactionReceipt, useAccount, useChainId } from "wagmi";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import Countdown from "react-countdown";
import { toastTx } from "@/lib/toastTx";
import { createPublicClient, http, formatUnits } from "viem";

interface OrderWithFee {
  id?: string;
  assetName?: string;
  orderType: 'buy' | 'sell';
  sizeToOffer?: number;
  minimalBid?: number;
  targetValuation?: number;
  feeBps?: number;
  platformFeePercent?: string;
  contractAddress?: `0x${string}`;
  onChainStatus?: 'CREATED' | 'AWAITING_COUNTERPARTY_DEPOSIT' | 'BOTH_FUNDED' | 'COMPLETED' | 'CANCELED';
}

function Step({ label, active, done }: { label: string; active?: boolean; done?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs ${done ? 'bg-green-600' : active ? 'bg-purple-600' : 'bg-gray-700'}`}>{done ? '✓' : active ? '•' : ''}</div>
      <span className={`${done ? 'text-green-300' : active ? 'text-purple-300' : 'text-gray-400'}`}>{label}</span>
    </div>
  );
}

const Confetti = dynamic(() => import('react-confetti'), { ssr: false });

export default function DealStatusPage() {
  const params = useParams();
  const connectedChainId = useChainId();
  const searchParams = useSearchParams();
  const chainIdParam = searchParams?.get('chainId');
  const [resolvedChainId, setResolvedChainId] = useState<number | null>(null);
  const chainId = (resolvedChainId ?? (chainIdParam ? Number(chainIdParam) : connectedChainId)) as number;
  const id = (params?.id as string) || "";
  const [order, setOrder] = useState<OrderWithFee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  // On-chain reads
  const [resolvedContract, setResolvedContract] = useState<`0x${string}` | null>(null);
  const contractAddress = (resolvedContract as `0x${string}`) ?? order?.contractAddress;
  const { address: userAddress } = useAccount();

  // Fallback cache if wagmi reads fail (e.g., due to extension/network constraints)
  const [fallback, setFallback] = useState<{
    status?: number;
    vestingSchedule?: [boolean, bigint, bigint, bigint, bigint, bigint];
    seller?: `0x${string}`;
    buyer?: `0x${string}`;
    sellToken?: `0x${string}`;
    buyToken?: `0x${string}`;
    sellAmount?: bigint;
    buyAmount?: bigint;
    releaseDate?: bigint;
  } | null>(null);

  // Batch read (Multicall3) core fields to reduce RPC calls
  const { data: primaryReads } = useReadContracts({
    chainId,
    contracts: contractAddress ? [
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'status' },
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'vestingSchedule' },
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'seller' },
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'buyer' },
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'sellToken' },
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'buyToken' },
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'sellAmount' },
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'buyAmount' },
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'releaseDate' },
    ] : [],
    query: { enabled: !!contractAddress },
  }) as { data: { result?: any }[] | undefined } as any;

  const status = (primaryReads?.[0]?.result ?? undefined) as (number | undefined);
  const vestingSchedule = (primaryReads?.[1]?.result ?? undefined) as ([boolean, bigint, bigint, bigint, bigint, bigint] | undefined);
  const seller = (primaryReads?.[2]?.result ?? undefined) as (`0x${string}` | undefined);
  const buyer = (primaryReads?.[3]?.result ?? undefined) as (`0x${string}` | undefined);
  const sellToken = (primaryReads?.[4]?.result ?? undefined) as (`0x${string}` | undefined);
  const buyToken = (primaryReads?.[5]?.result ?? undefined) as (`0x${string}` | undefined);
  const sellAmount = (primaryReads?.[6]?.result ?? undefined) as (bigint | undefined);
  const buyAmount = (primaryReads?.[7]?.result ?? undefined) as (bigint | undefined);
  const releaseDate = (primaryReads?.[8]?.result ?? undefined) as (bigint | undefined);

  const effSeller = seller ?? fallback?.seller;
  const effBuyer = buyer ?? fallback?.buyer;
  const effSellToken = sellToken ?? fallback?.sellToken;
  const effBuyToken = buyToken ?? fallback?.buyToken;
  const effSellAmount = sellAmount ?? fallback?.sellAmount;
  const effBuyAmount = buyAmount ?? fallback?.buyAmount;
  const effReleaseDate = releaseDate ?? fallback?.releaseDate;

  // Batch read deposit flags once seller/buyer are known
  const { data: depositReads } = useReadContracts({
    chainId,
    contracts: (contractAddress && effSeller && effBuyer) ? [
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'hasDeposited', args: [effSeller] },
      { abi: (dealAbi as any).abi, address: contractAddress, functionName: 'hasDeposited', args: [effBuyer] },
    ] : [],
    query: { enabled: !!contractAddress && !!effSeller && !!effBuyer },
  }) as { data: { result?: any }[] | undefined } as any;

  const sellerDeposited = (depositReads?.[0]?.result ?? undefined) as (boolean | undefined);
  const buyerDeposited = (depositReads?.[1]?.result ?? undefined) as (boolean | undefined);

  // Token metadata (decimals) for human-readable formatting
  const { data: tokenMetaReads } = useReadContracts({
    chainId,
    contracts: (effSellToken && effBuyToken) ? [
      { abi: (erc20Abi as any).abi, address: effSellToken, functionName: 'decimals' },
      { abi: (erc20Abi as any).abi, address: effBuyToken, functionName: 'decimals' },
    ] : [],
    query: { enabled: !!effSellToken && !!effBuyToken },
  }) as { data: { result?: any }[] | undefined } as any;

  const sellDecimals = (tokenMetaReads?.[0]?.result ?? undefined) as (number | undefined);
  const buyDecimals = (tokenMetaReads?.[1]?.result ?? undefined) as (number | undefined);

  // Debug: log participants and connected wallet whenever they change
  useEffect(() => {
    if (!contractAddress) return;
    // eslint-disable-next-line no-console
    console.log('[Deal Debug]', {
      orderId: id,
      contractAddress,
      seller: effSeller,
      buyer: effBuyer,
      connectedWallet: userAddress,
    });
  }, [id, contractAddress, effSeller, effBuyer, userAddress]);

  const { writeContractAsync, data: txHash, isPending } = useWriteContract();
  const { isLoading: isWithdrawing, isSuccess: withdrawSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const [flowPending, setFlowPending] = useState(false);

  // Resolve chain/contract by orderId via backend subgraph if missing
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (chainIdParam) return; // already provided in URL
      try {
        const res = await resolveDealByOrderId(id);
        if (cancelled) return;
        if (res?.chainId) setResolvedChainId(res.chainId);
        if (res?.contractAddress) setResolvedContract(res.contractAddress as `0x${string}`);
      } catch {}
    })();
    return () => { cancelled = true };
  }, [id, chainIdParam]);

  // Fallback multicall (direct viem client) if wagmi results are missing
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!contractAddress) return;
      // If seller/buyer still missing, attempt direct multicall
      if (seller && buyer && sellToken && buyToken && sellAmount && buyAmount && releaseDate) return;
      try {
        const rpcUrl = chainId === 97 ? 'https://bsc-testnet-rpc.publicnode.com' : 'https://testnet.riselabs.xyz';
        const client = createPublicClient({ transport: http(rpcUrl) });
        const res = await client.multicall({
          contracts: [
            { abi: (dealAbi as any).abi, address: contractAddress!, functionName: 'status' },
            { abi: (dealAbi as any).abi, address: contractAddress!, functionName: 'vestingSchedule' },
            { abi: (dealAbi as any).abi, address: contractAddress!, functionName: 'seller' },
            { abi: (dealAbi as any).abi, address: contractAddress!, functionName: 'buyer' },
            { abi: (dealAbi as any).abi, address: contractAddress!, functionName: 'sellToken' },
            { abi: (dealAbi as any).abi, address: contractAddress!, functionName: 'buyToken' },
            { abi: (dealAbi as any).abi, address: contractAddress!, functionName: 'sellAmount' },
            { abi: (dealAbi as any).abi, address: contractAddress!, functionName: 'buyAmount' },
            { abi: (dealAbi as any).abi, address: contractAddress!, functionName: 'releaseDate' },
          ],
          allowFailure: true,
          multicallAddress: '0xcA11bde05977b3631167028862bE2a173976CA11',
        });
        if (cancelled) return;
        const next = {
          status: res?.[0]?.result as number | undefined,
          vestingSchedule: res?.[1]?.result as any,
          seller: res?.[2]?.result as any,
          buyer: res?.[3]?.result as any,
          sellToken: res?.[4]?.result as any,
          buyToken: res?.[5]?.result as any,
          sellAmount: res?.[6]?.result as any,
          buyAmount: res?.[7]?.result as any,
          releaseDate: res?.[8]?.result as any,
        } as typeof fallback;
        setFallback(prev => ({ ...prev, ...next }));
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error('[Deal Fallback Multicall] error', e);
      }
    })();
    return () => { cancelled = true };
  }, [chainId, contractAddress, seller, buyer, sellToken, buyToken, sellAmount, buyAmount, releaseDate]);

  const claimable = useMemo(() => {
    if (!vestingSchedule) return 0n;
    const [active, totalAmount, startDate, duration, cliff, releasedAmount] = vestingSchedule;
    if (!active) return 0n;
    const now = BigInt(Math.floor(Date.now() / 1000));
    if (now < startDate) return 0n;
    if (now < startDate + cliff) return 0n;
    if (now >= startDate + duration) return totalAmount - releasedAmount;
    const elapsed = now - startDate;
    const vested = (totalAmount * elapsed) / duration;
    if (vested <= releasedAmount) return 0n;
    return vested - releasedAmount;
  }, [vestingSchedule]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getOrderById(id);
        if (!mounted) return;
        setOrder(data.order);
      } catch (e: any) {
        setError(e?.response?.data?.error || "Failed to load order");
      } finally {
        setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [id]);

  // Trigger confetti when deal completes (always define hooks before any early returns)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (order?.onChainStatus === 'COMPLETED' || (typeof status === 'number' && Number(status) === 2)) {
      setCelebrate(true);
      const t = setTimeout(() => setCelebrate(false), 6000);
      return () => clearTimeout(t);
    }
  }, [order?.onChainStatus, status]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="animate-pulse rounded-lg border border-gray-700 bg-gray-800/50 p-6">
          Loading deal status...
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="rounded-lg border border-red-700 bg-red-900/30 p-6 text-red-200">
          {error || "Order not found"}
        </div>
      </div>
    );
  }

  const feeBps = order.feeBps ?? 50;
  const feePercent = feeBps / 100; // e.g. 0.5

  const bpsDivisor = 10000n;
  const feeBpsBig = BigInt(feeBps);
  const vestingActive = !!vestingSchedule?.[0];

  const formatAmt = (amt?: bigint, decimals?: number) => {
    if (amt === undefined) return '—';
    if (decimals === undefined) return amt.toString();
    try { return formatUnits(amt, decimals); } catch { return amt.toString(); }
  };

  // Seller receives buyToken; Buyer receives sellToken
  const grossSellerBuy = effBuyAmount ?? 0n;
  const feeSellerBuy = (grossSellerBuy * feeBpsBig) / bpsDivisor;
  const netSellerBuy = grossSellerBuy - feeSellerBuy;

  const grossBuyerSell = effSellAmount ?? 0n;
  const feeBuyerSell = vestingActive ? 0n : (grossBuyerSell * feeBpsBig) / bpsDivisor;
  const netBuyerSell = grossBuyerSell - feeBuyerSell;

  const stepData = (() => {
    // Fallback to API-provided onChainStatus if no on-chain read
    const s = typeof status === 'number' ? status : undefined;
    // OTCDeal.Status: 0 Created, 1 BothPartiesFunded, 2 Completed, 3 Canceled
    // Map to 4-step UI: Created -> Funded -> Released/Completed, Canceled handled separately
    const createdDone = s !== undefined ? s >= 0 : order.onChainStatus === 'CREATED' || order.onChainStatus === 'AWAITING_COUNTERPARTY_DEPOSIT' || order.onChainStatus === 'BOTH_FUNDED' || order.onChainStatus === 'COMPLETED';
    const fundedDone = s !== undefined ? s >= 1 : order.onChainStatus === 'BOTH_FUNDED' || order.onChainStatus === 'COMPLETED';
    const completedDone = s !== undefined ? s === 2 : order.onChainStatus === 'COMPLETED';
    const canceled = s !== undefined ? s === 3 : order.onChainStatus === 'CANCELED';
    return { createdDone, fundedDone, completedDone, canceled };
  })();

  const handleWithdraw = async () => {
    if (!contractAddress) return;
    await toastTx(
      writeContractAsync({
        abi: (dealAbi as any).abi,
        address: contractAddress,
        functionName: 'withdrawVested',
        args: [],
      }),
      { pending: 'Submitting withdrawal...', success: (h: any) => `Withdrawal submitted: ${h}`, error: 'Withdrawal failed' }
    );
  };

  const isSeller = effSeller && userAddress && effSeller.toLowerCase() === userAddress.toLowerCase();
  const isBuyer = effBuyer && userAddress && effBuyer.toLowerCase() === userAddress.toLowerCase();
  const myToken = isSeller ? effSellToken : isBuyer ? effBuyToken : undefined;
  const myAmount = isSeller ? effSellAmount : isBuyer ? effBuyAmount : undefined;
  const iDeposited = isSeller ? sellerDeposited : isBuyer ? buyerDeposited : undefined;

  const handleApproveAndDeposit = async () => {
    if (!contractAddress || !myToken || !myAmount || !userAddress) return;
    try {
      setFlowPending(true);
      const client = createPublicClient({ transport: http('https://testnet.riselabs.xyz') });

      // 1) Check allowance
      let needApprove = true;
      try {
        const allowance = await client.readContract({
          abi: (erc20Abi as any).abi,
          address: myToken,
          functionName: 'allowance',
          args: [userAddress as `0x${string}`, contractAddress],
        }) as bigint;
        needApprove = allowance < (myAmount as bigint);
      } catch {
        // If reading allowance fails, proceed with approval for safety
        needApprove = true;
      }

      // 2) If needed, approve and wait for confirmation
      if (needApprove) {
        const approveHash = await toastTx(
          writeContractAsync({
            abi: (erc20Abi as any).abi,
            address: myToken,
            functionName: 'approve',
            args: [contractAddress, myAmount],
          }),
          { pending: 'Approving token...', success: (h: any) => `Approval submitted: ${h}`, error: 'Approval failed' }
        );
        // Wait for confirmation before deposit
        try {
          await client.waitForTransactionReceipt({ hash: approveHash as `0x${string}` });
        } catch (e) {
          throw new Error('Approval not confirmed on-chain');
        }
      }

      // 3) Deposit
      await toastTx(
        writeContractAsync({
          abi: (dealAbi as any).abi,
          address: contractAddress,
          functionName: 'deposit',
          args: [],
        }),
        { pending: 'Depositing...', success: (h: any) => `Deposit submitted: ${h}`, error: 'Deposit failed' }
      );
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('[Approve&Deposit] flow error', e);
    } finally {
      setFlowPending(false);
    }
  };

  const handleRelease = async () => {
    if (!contractAddress) return;
    await toastTx(
      writeContractAsync({
        abi: (dealAbi as any).abi,
        address: contractAddress,
        functionName: 'release',
        args: [],
      }),
      { pending: 'Submitting release...', success: (h: any) => `Release submitted: ${h}`, error: 'Release failed' }
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/10 to-gray-900 text-white">
      {celebrate && <Confetti numberOfPieces={300} recycle={false} />}
      <div className="container mx-auto px-6 py-10">
        <h1 className="mb-2 font-space-grotesk text-3xl">Deal Status</h1>
        <p className="mb-8 text-gray-300">Order #{order.id}</p>

        {/* Stepper */}
        <div className="mb-6 rounded-xl border border-purple-500/30 bg-gray-900/70 p-6">
          <h2 className="mb-4 font-space-grotesk text-xl font-semibold">Progress</h2>
          {stepData.canceled ? (
            <div className="rounded-md border border-red-700 bg-red-900/30 p-4 text-red-200">This deal was canceled.</div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              <Step label="Created" done={stepData.createdDone} active={!stepData.fundedDone && !stepData.completedDone} />
              <Step label="Both Funded" done={stepData.fundedDone} active={!stepData.completedDone && stepData.createdDone} />
              <Step label="Completed" done={stepData.completedDone} active={stepData.fundedDone && !stepData.completedDone} />
            </div>
          )}
          {stepData.completedDone && (
            <div className="mt-4 rounded-lg border border-green-600/30 bg-green-900/20 p-4 text-green-200">
              🎉 Deal completed! Funds have been exchanged successfully.
            </div>
          )}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-purple-500/30 bg-gray-900/70 p-6">
            <h2 className="mb-4 font-space-grotesk text-xl font-semibold">Summary</h2>
            <div className="space-y-2 text-sm text-gray-300">
              <div className="flex items-center justify-between">
                <span>Asset:</span>
                <span className="font-semibold text-white">{order.assetName || "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Order Type:</span>
                <span className="font-semibold text-white">{order.orderType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Target Valuation:</span>
                <span className="font-semibold text-white">{order.targetValuation ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Contract Address:</span>
                <span className="font-mono text-xs text-gray-400">{order.contractAddress || '—'}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-purple-500/30 bg-gray-900/70 p-6">
            <h2 className="mb-4 font-space-grotesk text-xl font-semibold">Fee Breakdown</h2>
            <div className="space-y-3 text-sm text-gray-300">
              <div className="flex items-center justify-between">
                <span>Platform Fee (bps)</span>
                <span className="font-semibold text-white">{feeBps} bps ({feePercent}%)</span>
              </div>

              {/* Seller payout (buy token) */}
              <div className="mt-3 rounded-lg border border-gray-700/60 bg-gray-900/40 p-3">
                <div className="mb-2 text-xs uppercase tracking-wide text-gray-400">Seller payout (buy token)</div>
                <div className="flex items-center justify-between">
                  <span>Amount</span>
                  <span className="font-mono text-white">{formatAmt(grossSellerBuy, buyDecimals)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Platform Fee</span>
                  <span className="font-mono text-white">{formatAmt(feeSellerBuy, buyDecimals)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">You Will Receive</span>
                  <span className="font-mono font-semibold text-emerald-300">{formatAmt(netSellerBuy, buyDecimals)}</span>
                </div>
              </div>

              {/* Buyer payout (sell token) */}
              <div className="mt-3 rounded-lg border border-gray-700/60 bg-gray-900/40 p-3">
                <div className="mb-2 text-xs uppercase tracking-wide text-gray-400">Buyer payout (sell token){vestingActive && ' • vesting'}</div>
                <div className="flex items-center justify-between">
                  <span>Amount</span>
                  <span className="font-mono text-white">{formatAmt(grossBuyerSell, sellDecimals)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Platform Fee</span>
                  <span className="font-mono text-white">{formatAmt(feeBuyerSell, sellDecimals)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">You Will Receive{vestingActive && ' (via vesting)'}</span>
                  <span className="font-mono font-semibold text-emerald-300">{formatAmt(netBuyerSell, sellDecimals)}</span>
                </div>
                {vestingActive && (
                  <p className="mt-2 text-xs text-gray-400">In vesting deals, platform fees are applied to the seller payout (buy token). Withdrawals by the buyer are fee-free and unlock linearly per schedule.</p>
                )}
              </div>

              <p className="text-xs text-gray-400">Actual fees are applied on-chain at escrow execution time based on factory feeBps.</p>
            </div>
          </div>
        </div>

        {/* Participants */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-gray-700 bg-gray-900/50 p-6">
            <h3 className="mb-2 font-space-grotesk text-lg font-semibold">Participants</h3>
            <div className="space-y-2 text-sm text-gray-300">
              <div className="flex items-center justify-between">
                <span>Seller</span>
                <span className="font-mono text-xs text-gray-300">
              {effSeller ? `${effSeller.slice(0,6)}...${effSeller.slice(-4)}` : '—'}
              {effSeller && userAddress && effSeller.toLowerCase() === userAddress.toLowerCase() && (
                    <span className="ml-2 rounded bg-green-700/30 px-2 py-0.5 text-[10px] text-green-200">You</span>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Buyer</span>
                <span className="font-mono text-xs text-gray-300">
              {effBuyer ? `${effBuyer.slice(0,6)}...${effBuyer.slice(-4)}` : '—'}
              {effBuyer && userAddress && effBuyer.toLowerCase() === userAddress.toLowerCase() && (
                    <span className="ml-2 rounded bg-green-700/30 px-2 py-0.5 text-[10px] text-green-200">You</span>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 text-xs text-gray-400">
                <span>Your wallet</span>
                <span className="font-mono">{userAddress ? `${userAddress.slice(0,6)}...${userAddress.slice(-4)}` : 'Not connected'}</span>
              </div>
              <p className="mt-3 text-xs text-gray-400">To interact, connect a wallet that matches the Seller or Buyer address above, and ensure you are on Rise Testnet (11155931).</p>
            </div>
          </div>
        </div>

        {/* Vesting Dashboard */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-gray-700 bg-gray-900/50 p-6">
            <h3 className="mb-2 font-space-grotesk text-lg font-semibold">Vesting Dashboard</h3>
            {vestingSchedule && vestingSchedule[0] ? (
              <div className="space-y-3 text-sm text-gray-300">
                <div className="flex items-center justify-between">
                  <span>Total Amount</span>
                  <span className="font-mono">{vestingSchedule[1].toString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Released</span>
                  <span className="font-mono">{vestingSchedule[5].toString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Claimable now</span>
                  <span className="font-mono">{claimable.toString()}</span>
                </div>
                <div className="h-2 w-full rounded bg-gray-800">
                  <div
                    className="h-2 rounded bg-purple-600"
                    style={{ width: `${Math.min(100, Number(vestingSchedule[5] * 100n / (vestingSchedule[1] || 1n)))}%` }}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleWithdraw}
                    disabled={!contractAddress || claimable === 0n || isPending || isWithdrawing}
                    className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold hover:bg-purple-500 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isPending || isWithdrawing ? 'Withdrawing...' : 'Withdraw vested' }
                  </button>
                </div>
                {withdrawSuccess && (
                  <div className="rounded-md border border-green-700 bg-green-900/30 p-2 text-green-200">Withdrawal confirmed.</div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-300">No vesting schedule detected for this deal.</p>
            )}
          </div>
          <div className="rounded-xl border border-gray-700 bg-gray-900/50 p-6">
            <h3 className="mb-2 font-space-grotesk text-lg font-semibold">Notes</h3>
            <p className="text-sm text-gray-300">Status is updated live when a contract address is linked to this order.</p>
          </div>
        </div>

        {/* Time to Release */}
        {effReleaseDate && Number(effReleaseDate) * 1000 > Date.now() && (
          <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-900/20 p-6">
            <h2 className="mb-3 font-space-grotesk text-xl font-semibold text-amber-200">Time to Release</h2>
            <div className="text-amber-100 text-sm">
              <Countdown date={Number(effReleaseDate) * 1000} />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 rounded-xl border border-purple-500/30 bg-gray-900/70 p-6">
          <h2 className="mb-4 font-space-grotesk text-xl font-semibold">Actions</h2>
          {(!isSeller && !isBuyer) ? (
            userAddress ? (
              <p className="text-sm text-amber-200">Your connected wallet does not match the Seller or Buyer for this escrow. Connect the participating wallet to proceed.</p>
            ) : (
              <p className="text-sm text-gray-300">Connect your wallet to interact with this escrow.</p>
            )
          ) : (
            <div className="flex flex-wrap gap-3 text-sm">
              <button
                onClick={handleApproveAndDeposit}
                disabled={!contractAddress || !myToken || !myAmount || !!iDeposited || isPending || flowPending}
                className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {flowPending ? 'Processing...' : `Approve & Deposit ${isSeller ? '(SELL)' : '(BUY)'}`}
              </button>
              <button
                onClick={handleRelease}
                disabled={!contractAddress || (typeof status !== 'number' || status !== 1) || (effReleaseDate ? Number(effReleaseDate) * 1000 > Date.now() : false) || isPending || flowPending}
                className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Release (after timelock)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

