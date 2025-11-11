"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAccount, useChainId, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { toast } from "sonner";
import dealAbi from "@/abis/OTCDeal.json";
import { adminGetMe, type AdminMe, adminGetDealDetails, type DealDetails } from "@/services/admin";
import { toastTx } from "@/lib/toastTx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { 
  Users, 
  Coins, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  ExternalLink,
  TrendingUp,
  Shield,
  ArrowRight,
  Loader2
} from "lucide-react";
import { formatUnits, createPublicClient, http, type Address } from "viem";
import { FACTORY_ABI, FACTORY_ADDRESS } from "@/lib/contracts";

function formatStatus(s: number | undefined) {
  switch (s) {
    case 0: return 'Created';
    case 1: return 'BothPartiesFunded';
    case 2: return 'Completed';
    case 3: return 'Canceled';
    default: return 'Unknown';
  }
}

function getStatusColor(s: number | undefined) {
  switch (s) {
    case 0: return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    case 1: return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
    case 2: return 'bg-green-500/10 text-green-400 border-green-500/20';
    case 3: return 'bg-red-500/10 text-red-400 border-red-500/20';
    default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
  }
}

function getStatusIcon(s: number | undefined) {
  switch (s) {
    case 0: return <AlertCircle className="h-4 w-4" />;
    case 1: return <Clock className="h-4 w-4" />;
    case 2: return <CheckCircle2 className="h-4 w-4" />;
    case 3: return <XCircle className="h-4 w-4" />;
    default: return <AlertCircle className="h-4 w-4" />;
  }
}

export default function AdminDealPage() {
  const { address: dealAddress } = useParams<{ address: `0x${string}` }>();
  const chainId = useChainId();
  const { address: wallet } = useAccount();
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming } = useWaitForTransactionReceipt({ hash });
  const [me, setMe] = useState<AdminMe | null>(null);
  const [dealDetails, setDealDetails] = useState<DealDetails | null>(null);
  const [snap, setSnap] = useState<any | null>(null);
  const [resolvedChainId, setResolvedChainId] = useState<number | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);

// Subgraph-first resolver; optional on-chain supplement for token amounts
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!dealAddress) return;

        const urls = [
          { url: process.env.NEXT_PUBLIC_CHAPEL_SUBGRAPH || process.env.NEXT_PUBLIC_SUBGRAPH_URL_CHAPEL, chainId: 97 },
          { url: process.env.NEXT_PUBLIC_RISE_SUBGRAPH || process.env.NEXT_PUBLIC_SUBGRAPH_URL_RISE_SEPOLIA, chainId: 11155931 },
        ].filter((x) => x.url) as Array<{ url: string; chainId: number }>;

        const query = `
          query DealByAddress($addr: Bytes!) {
            deals(where: { dealAddress: $addr }, first: 1) {
              id
              dealAddress
              seller
              buyer
              status
              sellerDeposited
              buyerDeposited
              createdAt
              orderId
            }
          }
        `;

        for (const { url, chainId: cid } of urls) {
          try {
            const res = await fetch(url!, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables: { addr: dealAddress } }) });
            const j = await res.json();
            const d = j?.data?.deals?.[0];
            if (d) {
              if (!mounted) return;
              setResolvedChainId(cid);
              // Minimal snapshot from subgraph
              setSnap({
                seller: d.seller,
                buyer: d.buyer,
                status: d.status === 'CREATED' ? 0 : d.status === 'BOTH_FUNDED' ? 1 : d.status === 'COMPLETED' ? 2 : d.status === 'CANCELED' ? 3 : 0,
                sellerDeposited: !!d.sellerDeposited,
                buyerDeposited: !!d.buyerDeposited,
                orderId: d.orderId,
                releaseDate: 0,
                feeCollector: '0x0000000000000000000000000000000000000000',
                feeBps: 0,
                sellToken: '0x0000000000000000000000000000000000000000',
                sellAmount: 0,
                buyToken: '0x0000000000000000000000000000000000000000',
                buyAmount: 0,
                stakingContract: '0x0000000000000000000000000000000000000000',
                stakingRequirement: 0,
                vestingActive: false,
                vestingTotal: 0,
                vestingStart: 0,
                vestingDuration: 0,
                vestingCliff: 0,
                vestingReleased: 0,
              });
              return;
            }
          } catch {}
        }

        if (mounted) setLoadErr('Deal not found in subgraphs');
      } catch (e: any) {
        if (mounted) setLoadErr(e?.message || 'Failed to load deal');
      }
    })();
    return () => { mounted = false };
  }, [dealAddress]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try { 
        const m = await adminGetMe(); 
        if (mounted) setMe(m); 
      } catch {}
    })();
    return () => { mounted = false };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const details = await adminGetDealDetails(dealAddress);
        if (mounted) setDealDetails(details);
      } catch (error) {
        console.error("Failed to load deal details:", error);
      }
    })();
    return () => { mounted = false };
  }, [dealAddress]);

const onCall = async (fn: 'adminFinalize' | 'release' | 'adminApproveVesting' | 'adminRefund') => {
    const API = process.env.NEXT_PUBLIC_API_BASE_URL || '';
    const action = fn === 'adminFinalize' ? 'finalize' : fn === 'adminApproveVesting' ? 'approve-vesting' : fn === 'adminRefund' ? 'refund' : 'release';
    try {
      // Try backend first (server-signed)
      const res = await fetch(`${API}/api/admin/deals/${dealAddress}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chainId: resolvedChainId }),
        credentials: 'include',
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j?.txHash) {
        toast.success(`${action} submitted by backend`, { description: j.txHash });
        return;
      }
      // Fallback to client wallet if backend fails
      if (!me?.evmAddress) { toast.error('Backend failed and wallet not linked'); return; }
      await toastTx(
        writeContractAsync({ address: dealAddress, abi: (dealAbi as any).abi, functionName: fn }),
        { pending: 'Submitting...', success: (h: any) => `Tx: ${h}`, error: 'Tx failed' }
      );
    } catch (e: any) {
      toast.error('Action failed', { description: e?.shortMessage || e?.message });
    }
  };

  if (loadErr) {
    return (
      <div className="p-4">
        <h2 className="text-xl">Deal Details</h2>
        <p className="text-red-400">{loadErr}</p>
      </div>
    );
  }
  if (!snap) {
    return (
      <div className="p-4">
        <h2 className="text-xl">Deal Details</h2>
        <p>Loading…</p>
      </div>
    );
  }

  const explorerUrl = resolvedChainId === 97
    ? `https://testnet.bscscan.com/address/${dealAddress}`
    : `https://explorer.testnet.riselabs.xyz/address/${dealAddress}`;

  const statusNum = Number(snap.status);
  const sellerAddr = snap.seller as string;
  const buyerAddr = snap.buyer as string;
  const sellerHasDeposited = Boolean(snap.sellerDeposited);
  const buyerHasDeposited = Boolean(snap.buyerDeposited);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-space-grotesk text-2xl text-white mb-1">Deal Details</h2>
          <p className="text-sm text-gray-400 font-mono">{String(dealAddress)}</p>
        </div>
        <a 
          href={explorerUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm transition-colors border border-gray-700"
        >
          <ExternalLink className="h-4 w-4" />
          <span className="hidden sm:inline">View on Explorer</span>
          <span className="sm:hidden">Explorer</span>
        </a>
      </div>

      {/* Status Banner */}
      <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 border-gray-700/50">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-xl ${getStatusColor(statusNum)}`}>
                {getStatusIcon(statusNum)}
              </div>
              <div>
                <p className="text-sm text-gray-400 mb-1">Deal Status</p>
                <p className="text-xl font-semibold text-white">{formatStatus(statusNum)}</p>
              </div>
            </div>
            {dealDetails?.data?.orderId && (
              <div className="text-right">
                <p className="text-sm text-gray-400 mb-1">Order ID</p>
                    <p className="text-sm font-mono text-white">{dealDetails?.data?.orderId || String(snap.orderId) || '—'}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Parties & Deposit Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Seller Card */}
        <Card className="bg-gray-800/50 border-gray-700/50">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 font-space-grotesk">
              <div className="p-1.5 rounded-lg bg-blue-500/10">
                <Users className="h-4 w-4 text-blue-400" />
              </div>
              Seller
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-gray-500 mb-1">Address</p>
              <p className="text-sm font-mono text-white break-all">{sellerAddr || '—'}</p>
            </div>
            <Separator className="bg-gray-700/50" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Deposit Status</span>
              {sellerHasDeposited ? (
                <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Deposited
                </Badge>
              ) : (
                <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                  <Clock className="h-3 w-3 mr-1" />
                  Pending
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Buyer Card */}
        <Card className="bg-gray-800/50 border-gray-700/50">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 font-space-grotesk">
              <div className="p-1.5 rounded-lg bg-green-500/10">
                <Users className="h-4 w-4 text-green-400" />
              </div>
              Buyer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-gray-500 mb-1">Address</p>
              <p className="text-sm font-mono text-white break-all">{buyerAddr || '—'}</p>
            </div>
            <Separator className="bg-gray-700/50" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Deposit Status</span>
              {buyerHasDeposited ? (
                <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Deposited
                </Badge>
              ) : (
                <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                  <Clock className="h-3 w-3 mr-1" />
                  Pending
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Token Amounts */}
      <Card className="bg-gray-800/50 border-gray-700/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 font-space-grotesk">
            <div className="p-1.5 rounded-lg bg-primary-500/10">
              <Coins className="h-4 w-4 text-primary-400" />
            </div>
            Token Exchange Details
          </CardTitle>
          <CardDescription>Assets being exchanged in this deal</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Sell Token */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500/5 to-transparent border border-blue-500/10">
              <p className="text-xs text-gray-500 mb-2">Seller Provides</p>
              <div className="space-y-2">
                <p className="text-lg font-semibold text-white">
                     {snap.sellAmount ? formatUnits(BigInt(snap.sellAmount), 18) : '0'}
                </p>
                <p className="text-xs text-gray-400 font-mono break-all">
                     {snap.sellToken || '—'}
                </p>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex justify-center">
              <div className="p-3 rounded-full bg-primary-500/10 border border-primary-500/20">
                <ArrowRight className="h-5 w-5 text-primary-400" />
              </div>
            </div>

            {/* Buy Token */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-green-500/5 to-transparent border border-green-500/10">
              <p className="text-xs text-gray-500 mb-2">Buyer Provides</p>
              <div className="space-y-2">
                <p className="text-lg font-semibold text-white">
                     {snap.buyAmount ? formatUnits(BigInt(snap.buyAmount), 18) : '0'}
                </p>
                <p className="text-xs text-gray-400 font-mono break-all">
                     {snap.buyToken || '—'}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Deal Configuration */}
      <Card className="bg-gray-800/50 border-gray-700/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 font-space-grotesk">
            <div className="p-1.5 rounded-lg bg-primary-500/10">
              <Shield className="h-4 w-4 text-primary-400" />
            </div>
            Deal Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 rounded-lg bg-gray-900/50">
              <p className="text-xs text-gray-500 mb-1">Order ID</p>
              <p className="text-sm text-white font-mono">{String(snap.orderId) || '—'}</p>
            </div>
            <div className="p-3 rounded-lg bg-gray-900/50">
              <p className="text-xs text-gray-500 mb-1">Release Date</p>
                    <p className="text-sm text-white">
                      {Number(snap.releaseDate) 
                        ? new Date(Number(snap.releaseDate) * 1000).toLocaleString() 
                        : 'Immediate'}
                    </p>
            </div>
            <div className="p-3 rounded-lg bg-gray-900/50">
              <p className="text-xs text-gray-500 mb-1">Fee Collector</p>
              <p className="text-xs text-white font-mono break-all">
                {snap.feeCollector && snap.feeCollector !== '0x0000000000000000000000000000000000000000' 
                  ? snap.feeCollector 
                  : '—'}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-gray-900/50">
              <p className="text-xs text-gray-500 mb-1">Platform Fee</p>
              <p className="text-sm text-white">{(Number(snap.feeBps || 0) / 10000).toFixed(2)}%</p>
            </div>
               {snap.stakingContract && snap.stakingContract !== '0x0000000000000000000000000000000000000000' && (
              <>
                <div className="p-3 rounded-lg bg-gray-900/50">
                  <p className="text-xs text-gray-500 mb-1">Staking Contract</p>
                    <p className="text-xs text-white font-mono break-all">{snap.stakingContract}</p>
                </div>
                <div className="p-3 rounded-lg bg-gray-900/50">
                  <p className="text-xs text-gray-500 mb-1">Staking Requirement</p>
                  <p className="text-sm text-white">
                       {snap.stakingRequirement ? formatUnits(BigInt(snap.stakingRequirement), 18) : '0'}
                  </p>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Vesting Schedule */}
      {(() => {
          const active = Boolean(snap.vestingActive);
          if (!active) return null;
          const total = BigInt(snap.vestingTotal || 0);
          const start = BigInt(snap.vestingStart || 0);
          const duration = BigInt(snap.vestingDuration || 0);
          const cliff = BigInt(snap.vestingCliff || 0);
          const released = BigInt(snap.vestingReleased || 0);

        return (
          <Card className="bg-gray-800/50 border-gray-700/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 font-space-grotesk">
                <div className="p-1.5 rounded-lg bg-purple-500/10">
                  <TrendingUp className="h-4 w-4 text-purple-400" />
                </div>
                Vesting Schedule
              </CardTitle>
              <CardDescription>Time-based token release configuration</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500/5 to-transparent border border-purple-500/10">
                  <p className="text-xs text-gray-500 mb-1">Total Amount</p>
                  <p className="text-sm font-semibold text-white">{formatUnits(total, 18)}</p>
                </div>
                <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500/5 to-transparent border border-purple-500/10">
                  <p className="text-xs text-gray-500 mb-1">Start Date</p>
                  <p className="text-sm text-white">{new Date(Number(start) * 1000).toLocaleString()}</p>
                </div>
                <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500/5 to-transparent border border-purple-500/10">
                  <p className="text-xs text-gray-500 mb-1">Duration</p>
                  <p className="text-sm text-white">{Number(duration) / 86400} days</p>
                </div>
                <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500/5 to-transparent border border-purple-500/10">
                  <p className="text-xs text-gray-500 mb-1">Cliff Period</p>
                  <p className="text-sm text-white">{Number(cliff) / 86400} days</p>
                </div>
                <div className="p-3 rounded-lg bg-gradient-to-br from-green-500/5 to-transparent border border-green-500/10">
                  <p className="text-xs text-gray-500 mb-1">Released Amount</p>
                  <p className="text-sm font-semibold text-green-400">{formatUnits(released, 18)}</p>
                </div>
                <div className="p-3 rounded-lg bg-gradient-to-br from-blue-500/5 to-transparent border border-blue-500/10">
                  <p className="text-xs text-gray-500 mb-1">Remaining</p>
                  <p className="text-sm font-semibold text-blue-400">{formatUnits(BigInt(total) - BigInt(released), 18)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })()}

      {/* Admin Actions */}
      <Card className="bg-gray-800/50 border-gray-700/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 font-space-grotesk">
            <div className="p-1.5 rounded-lg bg-red-500/10">
              <Shield className="h-4 w-4 text-red-400" />
            </div>
            Admin Actions
          </CardTitle>
          <CardDescription>Administrative controls for managing this deal</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!me?.evmAddress && (
            <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-300 mb-1">Wallet Not Linked</p>
                <p className="text-xs text-yellow-400/80">
                  Link your wallet in Admin Setup before performing any actions on this deal.
                </p>
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              onClick={() => onCall('adminFinalize')}
              disabled={!me?.evmAddress || isPending || isConfirming}
              className="bg-primary-600 hover:bg-primary-500 transition-all"
            >
              {isPending || isConfirming ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</>
              ) : (
                <><CheckCircle2 className="mr-2 h-4 w-4" /> Finalize (Immediate)</>
              )}
            </Button>
            
            <Button
              onClick={() => onCall('release')}
              disabled={!me?.evmAddress || isPending || isConfirming}
              variant="outline"
              className="border-primary-500/30 hover:bg-primary-500/10"
            >
              <Clock className="mr-2 h-4 w-4" />
              Release (Timelock)
            </Button>
            
            <Button
              onClick={() => onCall('adminApproveVesting')}
              disabled={!me?.evmAddress || isPending || isConfirming}
              variant="outline"
              className="border-purple-500/30 hover:bg-purple-500/10"
            >
              <TrendingUp className="mr-2 h-4 w-4" />
              Approve Vesting
            </Button>
            
            <Button
              onClick={() => onCall('adminRefund')}
              disabled={!me?.evmAddress || isPending || isConfirming}
              variant="destructive"
              className="bg-red-600 hover:bg-red-500"
            >
              <XCircle className="mr-2 h-4 w-4" />
              Refund Deal
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
