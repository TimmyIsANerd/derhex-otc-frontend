"use client"

import React, { useState, useEffect } from "react"
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt, useChainId } from "wagmi"
import { formatUnits } from "viem"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { 
  Clock, 
  Users, 
  ArrowRightLeft, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  Calendar,
  TrendingUp,
  Shield,
  ExternalLink,
  RefreshCw,
  Wallet,
  Lock,
  Unlock
} from "lucide-react"
import { toast } from "sonner"
import dealAbi from "@/abis/OTCDeal.json"
import erc20Abi from "@/abis/ERC20.json"
import { riseTestnet } from "@/lib/chains"
import { bscTestnet } from "wagmi/chains"

interface DealLifecycleManagerProps {
  dealAddress: `0x${string}`
  userRole?: "seller" | "buyer" | "admin" | "observer"
}

interface DealInfo {
  seller: string
  buyer: string
  sellToken: string
  sellAmount: bigint
  buyToken: string
  buyAmount: bigint
  status: number
  releaseDate: bigint
  hasSellerDeposited: boolean
  hasBuyerDeposited: boolean
  vestingSchedule: {
    active: boolean
    totalAmount: bigint
    startDate: bigint
    duration: bigint
    cliff: bigint
    releasedAmount: bigint
  }
  adminApproved: boolean
  stakingContract: string
  stakingRequirement: bigint
}

const STATUS_LABELS = {
  0: { label: "Created", color: "bg-blue-500", description: "Waiting for deposits" },
  1: { label: "Both Funded", color: "bg-yellow-500", description: "Ready for execution" },
  2: { label: "Completed", color: "bg-green-500", description: "Deal executed successfully" },
  3: { label: "Canceled", color: "bg-red-500", description: "Deal was canceled" }
}

export default function DealLifecycleManager({ 
  dealAddress, 
  userRole = "observer" 
}: DealLifecycleManagerProps) {
  const { address: connectedAddress } = useAccount()
  const chainId = useChainId()
  const [isLoading, setIsLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  
  const { writeContractAsync } = useWriteContract()

  // Read all deal information using wagmi hooks with current chain
  const { data: seller, isError: sellerError, refetch: refetchSeller } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'seller',
    chainId
  })

  const { data: buyer, refetch: refetchBuyer } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'buyer',
    chainId
  })

  const { data: sellToken, refetch: refetchSellToken } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'sellToken',
    chainId
  })

  const { data: sellAmount, refetch: refetchSellAmount } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'sellAmount',
    chainId
  })

  const { data: buyToken, refetch: refetchBuyToken } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'buyToken',
    chainId
  })

  const { data: buyAmount, refetch: refetchBuyAmount } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'buyAmount',
    chainId
  })

  const { data: status, refetch: refetchStatus } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'status',
    chainId
  })

  const { data: releaseDate, refetch: refetchReleaseDate } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'releaseDate',
    chainId
  })

  const zeroAddr = '0x0000000000000000000000000000000000000000' as `0x${string}`
  const { data: hasSellerDeposited, refetch: refetchHasSellerDeposited } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'hasDeposited',
    args: [((seller as string) || zeroAddr) as `0x${string}`],
    chainId
  })

  const { data: hasBuyerDeposited, refetch: refetchHasBuyerDeposited } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'hasDeposited',
    args: [((buyer as string) || zeroAddr) as `0x${string}`],
    chainId
  })

  // ERC20 metadata for better formatting
  const { data: sellDecimals } = useReadContract({
    address: (sellToken as string || zeroAddr) as `0x${string}`,
    abi: erc20Abi.abi,
    functionName: 'decimals',
    chainId
  })
  const { data: sellSymbol } = useReadContract({
    address: (sellToken as string || zeroAddr) as `0x${string}`,
    abi: erc20Abi.abi,
    functionName: 'symbol',
    chainId
  })
  const { data: buyDecimals } = useReadContract({
    address: (buyToken as string || zeroAddr) as `0x${string}`,
    abi: erc20Abi.abi,
    functionName: 'decimals',
    chainId
  })
  const { data: buySymbol } = useReadContract({
    address: (buyToken as string || zeroAddr) as `0x${string}`,
    abi: erc20Abi.abi,
    functionName: 'symbol',
    chainId
  })

  // Additional deal state
  const { data: vesting, refetch: refetchVesting } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'vestingSchedule',
    chainId
  })
  const { data: adminApprovedState, refetch: refetchAdminApproved } = useReadContract({
    address: dealAddress,
    abi: dealAbi.abi,
    functionName: 'adminApproved',
    chainId
  })

  // Combine all the data into dealInfo
  const dealInfo: DealInfo | null = React.useMemo(() => {
    if (!seller || !buyer || !sellToken || !buyToken || sellAmount === undefined || buyAmount === undefined) {
      return null
    }

    // vesting can be either array or named object
    const v: any = vesting || {}
    const vestingInfo = {
      active: Boolean(v.active ?? v[0] ?? false),
      totalAmount: (v.totalAmount ?? v[1] ?? 0n) as bigint,
      startDate: (v.startDate ?? v[2] ?? 0n) as bigint,
      duration: (v.duration ?? v[3] ?? 0n) as bigint,
      cliff: (v.cliff ?? v[4] ?? 0n) as bigint,
      releasedAmount: (v.releasedAmount ?? v[5] ?? 0n) as bigint,
    }

    return {
      seller: seller as string,
      buyer: buyer as string,
      sellToken: sellToken as string,
      sellAmount: sellAmount as bigint,
      buyToken: buyToken as string,
      buyAmount: buyAmount as bigint,
      status: (status as number) || 0,
      releaseDate: (releaseDate as bigint) || BigInt(0),
      hasSellerDeposited: (hasSellerDeposited as boolean) || false,
      hasBuyerDeposited: (hasBuyerDeposited as boolean) || false,
      vestingSchedule: vestingInfo,
      adminApproved: Boolean(adminApprovedState),
      stakingContract: "0x0000000000000000000000000000000000000000",
      stakingRequirement: BigInt(0)
    }
  }, [seller, buyer, sellToken, buyToken, sellAmount, buyAmount, status, releaseDate, hasSellerDeposited, hasBuyerDeposited, vesting, adminApprovedState])

  // Get current chain name for error messages
  const currentChainName = React.useMemo(() => {
    if (chainId === 11155931) return riseTestnet.name
    if (chainId === 97) return bscTestnet.name
    return 'the current network'
  }, [chainId])

  // Update loading state based on data availability
  React.useEffect(() => {
    if (sellerError) {
      setIsLoading(false)
      toast.error("Failed to load deal information. Please check the contract address and network.")
    } else if (dealInfo) {
      setIsLoading(false)
    }
  }, [dealInfo, sellerError])

  const loadDealInfo = async () => {
    setIsLoading(true)
    try {
      await Promise.all([
        refetchSeller?.(),
        refetchBuyer?.(),
        refetchSellToken?.(),
        refetchSellAmount?.(),
        refetchBuyToken?.(),
        refetchBuyAmount?.(),
        refetchStatus?.(),
        refetchReleaseDate?.(),
        refetchHasSellerDeposited?.(),
        refetchHasBuyerDeposited?.(),
        refetchVesting?.(),
        refetchAdminApproved?.(),
      ])
    } catch (e) {
      console.error('Failed to refresh deal info', e)
      toast.error('Failed to refresh deal info')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeposit = async () => {
    if (!dealInfo) return
    
    setActionLoading("deposit")
    try {
      let txHash: `0x${string}`
      try {
        txHash = await writeContractAsync({
          address: dealAddress,
          abi: dealAbi.abi,
          functionName: 'deposit',
          chainId
        })
      } catch (err: any) {
        if (/ChainMismatch/i.test(err?.name || '') || /chain id/i.test(err?.message || '')) {
          // Ask user to switch in their wallet and retry
          toast.message('Switch network', { description: `Please switch your wallet to ${currentChainName} and retry.` })
          // Retry once
          txHash = await writeContractAsync({
            address: dealAddress,
            abi: dealAbi.abi,
            functionName: 'deposit',
            chainId
          })
        } else {
          throw err
        }
      }
      
      toast.success("Deposit transaction submitted!")
      await loadDealInfo() // Refresh data
    } catch (error: any) {
      console.error("Deposit failed:", error)
      const desc = (error?.code === 4001 || /UserRejected/i.test(error?.name) || /rejected|denied/i.test(error?.shortMessage || error?.message))
        ? 'Request cancelled in wallet. No transaction was sent.'
        : (error?.shortMessage || error?.message)
      toast.error("Deposit failed", { description: desc })
    } finally {
      setActionLoading(null)
    }
  }

  const handleApproveToken = async (tokenAddress: string, amount: bigint) => {
    setActionLoading("approve")
    try {
      let txHash: `0x${string}`
      try {
        txHash = await writeContractAsync({
          address: tokenAddress as `0x${string}`,
          abi: erc20Abi.abi,
          functionName: 'approve',
          args: [dealAddress, amount],
          chainId
        })
      } catch (err: any) {
        if (/ChainMismatch/i.test(err?.name || '') || /chain id/i.test(err?.message || '')) {
          toast.message('Switch network', { description: `Please switch your wallet to ${currentChainName} and retry.` })
          txHash = await writeContractAsync({
            address: tokenAddress as `0x${string}`,
            abi: erc20Abi.abi,
            functionName: 'approve',
            args: [dealAddress, amount],
            chainId
          })
        } else {
          throw err
        }
      }
      
      toast.success("Token approval submitted!")
    } catch (error: any) {
      console.error("Approval failed:", error)
      const desc = (error?.code === 4001 || /UserRejected/i.test(error?.name) || /rejected|denied/i.test(error?.shortMessage || error?.message))
        ? 'Request cancelled in wallet. No transaction was sent.'
        : (error?.shortMessage || error?.message)
      toast.error("Approval failed", { description: desc })
    } finally {
      setActionLoading(null)
    }
  }

  const handleAdminAction = async (action: string) => {
    setActionLoading(action)
    try {
      let txHash: `0x${string}`
      try {
        txHash = await writeContractAsync({
          address: dealAddress,
          abi: dealAbi.abi,
          functionName: action,
          chainId
        })
      } catch (err: any) {
        if (/ChainMismatch/i.test(err?.name || '') || /chain id/i.test(err?.message || '')) {
          toast.message('Switch network', { description: `Please switch your wallet to ${currentChainName} and retry.` })
          txHash = await writeContractAsync({
            address: dealAddress,
            abi: dealAbi.abi,
            functionName: action,
            chainId
          })
        } else {
          throw err
        }
      }
      
      toast.success(`${action} transaction submitted!`)
      await loadDealInfo() // Refresh data
    } catch (error: any) {
      console.error(`${action} failed:`, error)
      const desc = (error?.code === 4001 || /UserRejected/i.test(error?.name) || /rejected|denied/i.test(error?.shortMessage || error?.message))
        ? 'Request cancelled in wallet. No transaction was sent.'
        : (error?.shortMessage || error?.message)
      toast.error(`${action} failed`, { description: desc })
    } finally {
      setActionLoading(null)
    }
  }

  const handleWithdrawVested = async () => {
    setActionLoading("withdrawVested")
    try {
      let txHash: `0x${string}`
      try {
        txHash = await writeContractAsync({
          address: dealAddress,
          abi: dealAbi.abi,
          functionName: 'withdrawVested',
          chainId
        })
      } catch (err: any) {
        if (/ChainMismatch/i.test(err?.name || '') || /chain id/i.test(err?.message || '')) {
          toast.message('Switch network', { description: `Please switch your wallet to ${currentChainName} and retry.` })
          txHash = await writeContractAsync({
            address: dealAddress,
            abi: dealAbi.abi,
            functionName: 'withdrawVested',
            chainId
          })
        } else {
          throw err
        }
      }
      
      toast.success("Vested withdrawal submitted!")
      await loadDealInfo() // Refresh data
    } catch (error: any) {
      console.error("Vested withdrawal failed:", error)
      const desc = (error?.code === 4001 || /UserRejected/i.test(error?.name) || /rejected|denied/i.test(error?.shortMessage || error?.message))
        ? 'Request cancelled in wallet. No transaction was sent.'
        : (error?.shortMessage || error?.message)
      toast.error("Vested withdrawal failed", { description: desc })
    } finally {
      setActionLoading(null)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading deal information...</span>
      </div>
    )
  }

  if (!dealInfo) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Failed to load deal information. Please check the contract address.
        </AlertDescription>
      </Alert>
    )
  }

  const statusInfo = STATUS_LABELS[dealInfo.status as keyof typeof STATUS_LABELS]
  const isUserSeller = connectedAddress?.toLowerCase() === dealInfo.seller.toLowerCase()
  const isUserBuyer = connectedAddress?.toLowerCase() === dealInfo.buyer.toLowerCase()
  const isUserParticipant = isUserSeller || isUserBuyer

  // Calculate progress
  const getProgress = () => {
    if (dealInfo.status === 3) return 0 // Canceled
    if (dealInfo.status === 2) return 100 // Completed
    
    let progress = 0
    if (dealInfo.hasSellerDeposited) progress += 25
    if (dealInfo.hasBuyerDeposited) progress += 25
    if (dealInfo.status === 1) progress += 25 // Both funded
    if (dealInfo.vestingSchedule.active && dealInfo.adminApproved) progress += 25
    
    return progress
  }

  return (
    <div className="space-y-6">
      {/* Deal Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5" />
              Deal Overview
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge className={`${statusInfo.color} text-white`}>
                {statusInfo.label}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={loadDealInfo}
                disabled={isLoading}
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <CardDescription>{statusInfo.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="font-semibold flex items-center gap-2">
                <Users className="h-4 w-4" />
                Participants
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Seller:</span>
                  <div className="flex items-center gap-2">
                    <code className="text-xs">{dealInfo.seller.slice(0, 6)}...{dealInfo.seller.slice(-4)}</code>
                    {dealInfo.hasSellerDeposited && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                    {isUserSeller && <Badge variant="outline">You</Badge>}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Buyer:</span>
                  <div className="flex items-center gap-2">
                    <code className="text-xs">{dealInfo.buyer.slice(0, 6)}...{dealInfo.buyer.slice(-4)}</code>
                    {dealInfo.hasBuyerDeposited && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                    {isUserBuyer && <Badge variant="outline">You</Badge>}
                  </div>
                </div>
              </div>
            </div>

              <div className="space-y-3">
                <h4 className="font-semibold">Exchange Details</h4>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Seller gives:</span>
                    <br />
                    {formatUnits(dealInfo.sellAmount, Number(sellDecimals ?? 18))} {String(sellSymbol || '').trim() || 'tokens'}
                  </div>
                  <div>
                    <span className="text-muted-foreground">Buyer gives:</span>
                    <br />
                    {formatUnits(dealInfo.buyAmount, Number(buyDecimals ?? 18))} {String(buySymbol || '').trim() || 'tokens'}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div>Seller deposited: <span className={dealInfo.hasSellerDeposited ? 'text-green-600' : 'text-red-600'}>{dealInfo.hasSellerDeposited ? 'Yes' : 'No'}</span></div>
                  <div>Buyer deposited: <span className={dealInfo.hasBuyerDeposited ? 'text-green-600' : 'text-red-600'}>{dealInfo.hasBuyerDeposited ? 'Yes' : 'No'}</span></div>
                  <div>Both funded: <span className={(dealInfo.hasSellerDeposited && dealInfo.hasBuyerDeposited) ? 'text-green-600' : 'text-yellow-600'}>{(dealInfo.hasSellerDeposited && dealInfo.hasBuyerDeposited) ? 'Yes' : 'No'}</span></div>
                </div>
              </div>
          </div>

          <Separator />

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Deal Progress</span>
              <span>{getProgress()}%</span>
            </div>
            <Progress value={getProgress()} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Vesting Information */}
      {dealInfo.vestingSchedule.active && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Vesting Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Total Amount:</span>
                <br />
                {formatUnits(dealInfo.vestingSchedule.totalAmount, 18)} tokens
              </div>
              <div>
                <span className="text-muted-foreground">Released:</span>
                <br />
                {formatUnits(dealInfo.vestingSchedule.releasedAmount, 18)} tokens
              </div>
              <div>
                <span className="text-muted-foreground">Start Date:</span>
                <br />
                {new Date(Number(dealInfo.vestingSchedule.startDate) * 1000).toLocaleString()}
              </div>
              <div>
                <span className="text-muted-foreground">Duration:</span>
                <br />
                {Number(dealInfo.vestingSchedule.duration) / (24 * 60 * 60)} days
              </div>
            </div>

            {dealInfo.vestingSchedule.cliff > 0 && (
              <Alert>
                <Clock className="h-4 w-4" />
                <AlertDescription>
                  Cliff period: {Number(dealInfo.vestingSchedule.cliff) / (24 * 60 * 60)} days
                </AlertDescription>
              </Alert>
            )}

            {!dealInfo.adminApproved && dealInfo.status === 1 && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Waiting for admin approval to enable vesting withdrawals
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Time Lock Information */}
      {dealInfo.releaseDate > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Time Lock
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Release Date</div>
                <div>{new Date(Number(dealInfo.releaseDate) * 1000).toLocaleString()}</div>
              </div>
              <div className="flex items-center gap-2">
                {Date.now() / 1000 >= Number(dealInfo.releaseDate) ? (
                  <>
                    <Unlock className="h-4 w-4 text-green-500" />
                    <span className="text-green-500">Unlocked</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 text-yellow-500" />
                    <span className="text-yellow-500">Locked</span>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Available Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* User Actions */}
          {isUserParticipant && dealInfo.status === 0 && (
            <div className="space-y-3">
              <h4 className="font-semibold">Your Actions</h4>
              
              {/* Approval and Deposit */}
              {((isUserSeller && !dealInfo.hasSellerDeposited) || 
                (isUserBuyer && !dealInfo.hasBuyerDeposited)) && (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => handleApproveToken(
                        isUserSeller ? dealInfo.sellToken : dealInfo.buyToken,
                        isUserSeller ? dealInfo.sellAmount : dealInfo.buyAmount
                      )}
                      disabled={actionLoading === "approve"}
                    >
                      {actionLoading === "approve" ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Wallet className="h-4 w-4 mr-2" />
                      )}
                      Approve Tokens
                    </Button>
                    
                    <Button
                      onClick={handleDeposit}
                      disabled={actionLoading === "deposit"}
                    >
                      {actionLoading === "deposit" ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <ArrowRightLeft className="h-4 w-4 mr-2" />
                      )}
                      Deposit
                    </Button>
                  </div>
                  
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      You need to approve token spending before depositing. 
                      Amount: {formatUnits(
                        isUserSeller ? dealInfo.sellAmount : dealInfo.buyAmount, 
                        Number(isUserSeller ? (sellDecimals ?? 18) : (buyDecimals ?? 18))
                      )} {(isUserSeller ? String(sellSymbol || '').trim() : String(buySymbol || '').trim()) || 'tokens'}
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {/* Already deposited */}
              {((isUserSeller && dealInfo.hasSellerDeposited) || 
                (isUserBuyer && dealInfo.hasBuyerDeposited)) && (
                <Alert>
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription>
                    You have successfully deposited your tokens. Waiting for counterparty.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {/* Vesting Withdrawals */}
          {isUserBuyer && 
           dealInfo.vestingSchedule.active && 
           dealInfo.adminApproved && 
           dealInfo.status === 1 && (
            <div className="space-y-2">
              <Button
                onClick={handleWithdrawVested}
                disabled={actionLoading === "withdrawVested"}
              >
                {actionLoading === "withdrawVested" ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <TrendingUp className="h-4 w-4 mr-2" />
                )}
                Withdraw Vested Tokens
              </Button>
            </div>
          )}

          {/* Admin Actions */}
          {userRole === "admin" && dealInfo.status === 1 && (
            <div className="space-y-3">
              <h4 className="font-semibold">Admin Actions</h4>
              <div className="flex flex-wrap gap-2">
                {!dealInfo.vestingSchedule.active && dealInfo.releaseDate === BigInt(0) && (
                  <Button
                    onClick={() => handleAdminAction("adminFinalize")}
                    disabled={actionLoading === "adminFinalize"}
                  >
                    {actionLoading === "adminFinalize" ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                    )}
                    Finalize Deal
                  </Button>
                )}

                {dealInfo.releaseDate > 0 && !dealInfo.vestingSchedule.active && (
                  <Button
                    onClick={() => handleAdminAction("release")}
                    disabled={actionLoading === "release" || Date.now() / 1000 < Number(dealInfo.releaseDate)}
                  >
                    {actionLoading === "release" ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Unlock className="h-4 w-4 mr-2" />
                    )}
                    Release (Time Lock)
                  </Button>
                )}

                {dealInfo.vestingSchedule.active && !dealInfo.adminApproved && (
                  <Button
                    onClick={() => handleAdminAction("adminApproveVesting")}
                    disabled={actionLoading === "adminApproveVesting"}
                  >
                    {actionLoading === "adminApproveVesting" ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <TrendingUp className="h-4 w-4 mr-2" />
                    )}
                    Approve Vesting
                  </Button>
                )}

                <Button
                  variant="destructive"
                  onClick={() => handleAdminAction("adminRefund")}
                  disabled={actionLoading === "adminRefund"}
                >
                  {actionLoading === "adminRefund" ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  Refund Deal
                </Button>
              </div>
            </div>
          )}

          {/* Seller Cancel */}
          {isUserSeller && 
           dealInfo.status === 0 && 
           !dealInfo.hasSellerDeposited && 
           !dealInfo.hasBuyerDeposited && (
            <Button
              variant="destructive"
              onClick={() => handleAdminAction("cancel")}
              disabled={actionLoading === "cancel"}
            >
              {actionLoading === "cancel" ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <AlertCircle className="h-4 w-4 mr-2" />
              )}
              Cancel Deal
            </Button>
          )}

          {/* No actions available */}
          {!isUserParticipant && userRole !== "admin" && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                You are viewing this deal as an observer. No actions available.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Contract Link */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Contract Address</div>
              <code className="text-xs text-muted-foreground">{dealAddress}</code>
            </div>
            <Button variant="outline" size="sm" asChild>
              <a
                href={`https://explorer.testnet.riselabs.xyz/address/${dealAddress}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}