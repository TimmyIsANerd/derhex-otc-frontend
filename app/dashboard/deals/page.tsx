"use client";

import { useEffect, useState, useMemo } from "react";
import { useAccount, useChainId, useWriteContract, usePublicClient } from "wagmi";
import { formatUnits } from "viem";
import { toast } from "sonner";
import { getMyDealsFromSubgraph, type EnrichedDeal } from "@/services/subgraph";
import dealAbi from "@/abis/OTCDeal.json";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Coins,
  ArrowRight,
  Loader2,
  ExternalLink,
  XCircle,
  Filter,
  TrendingUp
} from "lucide-react";
import { toastTx } from "@/lib/toastTx";

export default function DealsPage() {
  const { address: userAddress } = useAccount();
  const chainId = useChainId();
  const publicClient = usePublicClient();
  const [deals, setDeals] = useState<EnrichedDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("all");
  const { writeContractAsync, isPending } = useWriteContract();

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!userAddress) {
        setLoading(false);
        return;
      }
      
      try {
        console.log("Fetching deals for wallet:", userAddress);
        const subgraphDeals = await getMyDealsFromSubgraph(userAddress);
        console.log("Received deals from subgraph:", subgraphDeals);
        if (!mounted) return;
        setDeals(subgraphDeals);
      } catch (e: any) {
        console.error("Failed to load deals from subgraph:", e);
        toast.error("Failed to load deals", { description: "Could not fetch deals from subgraph" });
      } finally {
        setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [userAddress]);

  const handleDeposit = async (deal: EnrichedDeal) => {
    if (!deal.dealAddress || !userAddress || !publicClient) return;
    
    const role = getUserRole(deal);
    const tokenToDeposit = role === 'seller' ? deal.sellToken : deal.buyToken;
    const amountToDeposit = role === 'seller' ? deal.sellAmount : deal.buyAmount;

    if (!tokenToDeposit || !amountToDeposit) {
      toast.error('Invalid deal data');
      return;
    }

    try {
      // Step 1: Approve token spending
      const approvalToast = toast.loading('Step 1/2: Approving token spending...');
      
      const ERC20_ABI = [
        {
          name: 'approve',
          type: 'function',
          stateMutability: 'nonpayable',
          inputs: [
            { name: 'spender', type: 'address' },
            { name: 'amount', type: 'uint256' }
          ],
          outputs: [{ name: '', type: 'bool' }]
        }
      ];

      const approvalHash = await writeContractAsync({
        address: tokenToDeposit as `0x${string}`,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [deal.dealAddress, BigInt(amountToDeposit)],
      });

      // Wait for approval transaction to be confirmed
      toast.loading('Waiting for approval confirmation...', { id: approvalToast });
      await publicClient.waitForTransactionReceipt({ hash: approvalHash });
      
      toast.dismiss(approvalToast);
      toast.success('Approval confirmed! Proceeding to deposit...');

      // Step 2: Deposit tokens
      const depositToast = toast.loading('Step 2/2: Depositing tokens...');
      
      const depositHash = await writeContractAsync({
        address: deal.dealAddress as `0x${string}`,
        abi: (dealAbi as any).abi,
        functionName: 'deposit',
      });

      // Wait for deposit transaction to be confirmed
      toast.loading('Waiting for deposit confirmation...', { id: depositToast });
      await publicClient.waitForTransactionReceipt({ hash: depositHash });
      
      toast.dismiss(depositToast);
      toast.success('Tokens deposited successfully!');
      
      // Refresh deals after deposit is confirmed (wait a bit for subgraph to index)
      toast.info('Refreshing deals...', { duration: 3000 });
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      if (userAddress) {
        const refreshedDeals = await getMyDealsFromSubgraph(userAddress);
        setDeals(refreshedDeals);
        toast.success('Deal status updated!');
      }
    } catch (e: any) {
      toast.error('Transaction failed', { description: e?.shortMessage || e?.message });
    }
  };

  const getStatusInfo = (deal: EnrichedDeal) => {
    const isSeller = deal.seller?.toLowerCase() === userAddress?.toLowerCase();
    const hasDeposited = isSeller ? deal.sellerDeposited : deal.buyerDeposited;
    
    // Map string status from subgraph (handle both uppercase and title case)
    const statusUpper = deal.status?.toUpperCase();
    
    switch (statusUpper) {
      case 'CANCELED':
        return { label: 'Canceled', color: 'bg-red-500/10 text-red-400 border-red-500/20', icon: XCircle };
      case 'COMPLETED':
        return { label: 'Completed', color: 'bg-green-500/10 text-green-400 border-green-500/20', icon: CheckCircle2 };
      case 'BOTHPARTIESFUNDED':
      case 'BOTH_FUNDED':
        return { label: 'Both Funded', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', icon: CheckCircle2 };
      case 'CREATED':
      default:
        if (hasDeposited) {
          return { label: 'Awaiting Counterparty', color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', icon: Clock };
        }
        return { label: 'Awaiting Your Deposit', color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', icon: AlertCircle };
    }
  };

  const getUserRole = (deal: EnrichedDeal) => {
    if (!userAddress) return null;
    if (deal.seller?.toLowerCase() === userAddress.toLowerCase()) return 'seller';
    if (deal.buyer?.toLowerCase() === userAddress.toLowerCase()) return 'buyer';
    return null;
  };

  const getTokenInfo = (deal: EnrichedDeal) => {
    const role = getUserRole(deal);
    if (role === 'seller') {
      return {
        youProvide: { token: deal.sellToken, amount: BigInt(deal.sellAmount) },
        youReceive: { token: deal.buyToken, amount: BigInt(deal.buyAmount) }
      };
    } else {
      return {
        youProvide: { token: deal.buyToken, amount: BigInt(deal.buyAmount) },
        youReceive: { token: deal.sellToken, amount: BigInt(deal.sellAmount) }
      };
    }
  };

  const explorerUrl = (address: string) => {
    if (chainId === 97) return `https://testnet.bscscan.com/address/${address}`;
    return `https://explorer.testnet.riselabs.xyz/address/${address}`;
  };

  // Filter and categorize deals (must be before early returns to satisfy React hooks rules)
  const categorizedDeals = useMemo(() => {
    const active: EnrichedDeal[] = [];
    const pending: EnrichedDeal[] = [];
    const completed: EnrichedDeal[] = [];

    deals.forEach(deal => {
      const statusUpper = deal.status?.toUpperCase();
      if (statusUpper === 'COMPLETED' || statusUpper === 'CANCELED') {
        completed.push(deal);
      } else if (statusUpper === 'BOTHPARTIESFUNDED' || statusUpper === 'BOTH_FUNDED') {
        active.push(deal);
      } else {
        pending.push(deal);
      }
    });

    return { active, pending, completed, all: deals };
  }, [deals]);

  const filteredDeals = useMemo(() => {
    switch (activeTab) {
      case 'pending': return categorizedDeals.pending;
      case 'active': return categorizedDeals.active;
      case 'completed': return categorizedDeals.completed;
      default: return categorizedDeals.all;
    }
  }, [activeTab, categorizedDeals]);

  // Early returns after all hooks
  if (!userAddress) {
    return (
      <div className="max-w-2xl mx-auto mt-12">
        <Card className="bg-gray-800/50 border-gray-700/50">
          <CardContent className="pt-12 pb-12 text-center">
            <div className="mb-4 flex justify-center">
              <div className="p-4 rounded-full bg-yellow-500/10">
                <AlertCircle className="h-12 w-12 text-yellow-400" />
              </div>
            </div>
            <h3 className="text-xl font-space-grotesk text-white mb-2">Connect Your Wallet</h3>
            <p className="text-gray-400">
              Please connect your wallet to view your deals.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <Loader2 className="h-8 w-8 animate-spin text-primary-400" />
          <span>Loading deals from subgraph...</span>
          <span className="text-xs text-gray-500">Querying on-chain data</span>
        </div>
      </div>
    );
  }

  if (deals.length === 0) {
    return (
      <div className="max-w-2xl mx-auto mt-12">
        <Card className="bg-gray-800/50 border-gray-700/50">
          <CardContent className="pt-12 pb-12 text-center">
            <div className="mb-4 flex justify-center">
              <div className="p-4 rounded-full bg-gray-700/50">
                <Coins className="h-12 w-12 text-gray-400" />
              </div>
            </div>
            <h3 className="text-xl font-space-grotesk text-white mb-2">No Deals Found</h3>
            <p className="text-gray-400 mb-2">
              No deals found for your wallet address.
            </p>
            <p className="text-xs text-gray-500 font-mono">
              {userAddress}
            </p>
            <p className="text-xs text-gray-500 mt-4">
              Deals will appear here when you're added as a party (buyer or seller) to an escrow contract.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/10 to-gray-900">
      <div className="container mx-auto px-6 py-8">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-space-grotesk text-3xl text-white mb-2">My Deals</h2>
          <p className="text-sm text-gray-400">
            {userAddress ? `${userAddress.slice(0, 6)}...${userAddress.slice(-4)}` : '—'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="border-primary-500/30 text-primary-300">
            <TrendingUp className="h-3 w-3 mr-1" />
            {deals.length} Total
          </Badge>
        </div>
      </div>

      {/* Tabs for filtering */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-gray-800/50 border border-gray-700/50">
          <TabsTrigger value="all" className="data-[state=active]:bg-primary-600">
            All ({categorizedDeals.all.length})
          </TabsTrigger>
          <TabsTrigger value="pending" className="data-[state=active]:bg-orange-600">
            Pending ({categorizedDeals.pending.length})
          </TabsTrigger>
          <TabsTrigger value="active" className="data-[state=active]:bg-blue-600">
            Active ({categorizedDeals.active.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="data-[state=active]:bg-green-600">
            Completed ({categorizedDeals.completed.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {filteredDeals.length === 0 ? (
            <Card className="bg-gray-800/30 border-gray-700/50">
              <CardContent className="pt-12 pb-12 text-center">
                <div className="mb-4 flex justify-center">
                  <div className="p-4 rounded-full bg-gray-700/30">
                    <Filter className="h-8 w-8 text-gray-500" />
                  </div>
                </div>
                <p className="text-gray-400">No deals in this category</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredDeals.map((deal) => {
          const status = getStatusInfo(deal);
          const role = getUserRole(deal);
          const tokens = getTokenInfo(deal);
          const StatusIcon = status.icon;
          const isSeller = role === 'seller';
          const hasDeposited = isSeller ? deal.sellerDeposited : deal.buyerDeposited;
          const statusUpper = deal.status?.toUpperCase();
          const needsDeposit = statusUpper === 'CREATED' && !hasDeposited;

          // Debug logging
          console.log('Deal:', deal.dealAddress);
          console.log('Status:', deal.status);
          console.log('Role:', role);
          console.log('isSeller:', isSeller);
          console.log('hasDeposited:', hasDeposited);
          console.log('needsDeposit:', needsDeposit);

          return (
            <Card key={deal.dealAddress} className="bg-gray-800/50 border-gray-700/50 hover:border-gray-600/50 transition-all">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <CardTitle className="text-base font-space-grotesk">
                        {deal.orderId ? `#${deal.orderId}` : 'OTC Deal'}
                      </CardTitle>
                      <Badge className={`${status.color} border text-xs`}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {status.label}
                      </Badge>
                      {role && (
                        <Badge variant="outline" className="border-gray-600 text-gray-300 text-xs">
                          {role === 'seller' ? 'Seller' : 'Buyer'}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span className="font-mono truncate">{deal.dealAddress}</span>
                      <a
                        href={explorerUrl(deal.dealAddress)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-400 hover:text-primary-300 flex-shrink-0"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <Badge variant="outline" className="border-primary-500/20 text-primary-400 text-xs ml-auto">
                        {deal.network}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Token Exchange Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div className="p-4 rounded-lg bg-gradient-to-br from-orange-500/5 to-transparent border border-orange-500/10">
                    <p className="text-xs text-gray-500 mb-2">You Provide</p>
                    <p className="text-lg font-semibold text-white">
                      {tokens.youProvide.amount ? formatUnits(tokens.youProvide.amount, 18) : '—'}
                    </p>
                    <p className="text-xs text-gray-400 font-mono truncate mt-1">
                      {tokens.youProvide.token ? `${tokens.youProvide.token.slice(0, 6)}...${tokens.youProvide.token.slice(-4)}` : '—'}
                    </p>
                  </div>

                  <div className="flex justify-center">
                    <div className="p-2 rounded-full bg-primary-500/10 border border-primary-500/20">
                      <ArrowRight className="h-4 w-4 text-primary-400" />
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-gradient-to-br from-green-500/5 to-transparent border border-green-500/10">
                    <p className="text-xs text-gray-500 mb-2">You Receive</p>
                    <p className="text-lg font-semibold text-white">
                      {tokens.youReceive.amount ? formatUnits(tokens.youReceive.amount, 18) : '—'}
                    </p>
                    <p className="text-xs text-gray-400 font-mono truncate mt-1">
                      {tokens.youReceive.token ? `${tokens.youReceive.token.slice(0, 6)}...${tokens.youReceive.token.slice(-4)}` : '—'}
                    </p>
                  </div>
                </div>

                <Separator className="bg-gray-700/50" />

                {/* Action Section */}
                <div>
                  {needsDeposit && (
                    <div className="space-y-3">
                      <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-orange-400 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-orange-300 mb-1">Action Required</p>
                          <p className="text-xs text-orange-400/80 mb-2">
                            You need to deposit {tokens.youProvide.amount ? formatUnits(tokens.youProvide.amount, 18) : '—'} tokens into the escrow contract.
                          </p>
                          <p className="text-xs text-orange-300/60">
                            Token: <span className="font-mono">{tokens.youProvide.token ? `${tokens.youProvide.token.slice(0, 6)}...${tokens.youProvide.token.slice(-4)}` : '—'}</span>
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={() => handleDeposit(deal)}
                        disabled={isPending}
                        className="w-full bg-primary-600 hover:bg-primary-500"
                      >
                        {isPending ? (
                          <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</>
                        ) : (
                          <><Coins className="mr-2 h-4 w-4" /> Approve & Deposit Tokens</>
                        )}
                      </Button>
                      <p className="text-xs text-gray-500 text-center">
                        This will approve the contract to spend your tokens, then deposit them in one flow
                      </p>
                    </div>
                  )}

                  {hasDeposited && statusUpper === 'CREATED' && (
                    <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-blue-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-blue-300 mb-1">Deposit Confirmed</p>
                        <p className="text-xs text-blue-400/80">
                          You've deposited your tokens. Waiting for the counterparty to deposit theirs.
                        </p>
                      </div>
                    </div>
                  )}

                  {(statusUpper === 'BOTHPARTIESFUNDED' || statusUpper === 'BOTH_FUNDED') && (
                    <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-green-300 mb-1">Both Parties Funded</p>
                        <p className="text-xs text-green-400/80">
                          Both parties have deposited. The deal is now awaiting admin finalization or timelock release.
                        </p>
                      </div>
                    </div>
                  )}

                  {statusUpper === 'COMPLETED' && (
                    <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-green-300 mb-1">Deal Completed</p>
                        <p className="text-xs text-green-400/80">
                          This deal has been successfully completed and tokens have been exchanged.
                        </p>
                      </div>
                    </div>
                  )}

                  {statusUpper === 'CANCELED' && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-3">
                      <XCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-red-300 mb-1">Deal Canceled</p>
                        <p className="text-xs text-red-400/80">
                          This deal has been canceled. Any deposited funds have been refunded.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
            </div>
          )}
        </TabsContent>
      </Tabs>
        </div>
      </div>
    </div>
  );
}
