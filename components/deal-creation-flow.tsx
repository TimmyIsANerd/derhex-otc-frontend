"use client"

import React, { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useReadContract } from "wagmi"
import { parseUnits, formatUnits, isAddress } from "viem"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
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
  Copy,
  Info
} from "lucide-react"
import { toast } from "sonner"
import { adminCreateDeal, adminGetChains } from "@/services/admin"
import factoryAbi from "@/abis/OTCDealFactory.json"
import { getFactoryAddress } from "@/lib/addresses"
import dealAbi from "@/abis/OTCDeal.json"
import erc20Abi from "@/abis/ERC20.json"

// Common token addresses on Rise Testnet
const COMMON_TOKENS = {
  "USDC": "0x...", // Add actual addresses
  "USDT": "0x...",
  "WETH": "0x...",
  "WBTC": "0x..."
}

const dealCreationSchema = z.object({
  // Metadata
  orderId: z.string().min(1, "Order ID is required"),
  description: z.string().optional(),

  // Parties
  seller: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid seller address"),
  buyer: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid buyer address"),
  
  // Tokens and amounts
  sellToken: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid sell token address"),
  sellAmount: z.string().min(1, "Sell amount required"),
  buyToken: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid buy token address"),
  buyAmount: z.string().min(1, "Buy amount required"),
  
  // Deal type
  dealType: z.enum(["immediate", "timelock", "vesting"]).default("immediate"),
  
  // Time lock settings
  releaseDate: z.string().optional(),
  
  // Vesting settings
  vestingEnabled: z.boolean().default(false),
  vestingTotalAmount: z.string().optional(),
  vestingStartDate: z.string().optional(),
  vestingDuration: z.number().optional(), // in days
  vestingCliff: z.number().optional(), // in days
  
  // Staking requirements
  stakingEnabled: z.boolean().default(false),
  stakingContract: z.string().optional(),
  stakingRequirement: z.string().optional(),
}).superRefine((val, ctx) => {
  // If staking is enabled and a positive staking requirement is provided, stakingContract must be a non-empty 0x address
  const reqStr = (val.stakingRequirement || '').trim();
  const reqNum = Number(reqStr);
  const reqIsPositive = reqStr !== '' && !Number.isNaN(reqNum) && reqNum > 0;
  if (val.stakingEnabled && reqIsPositive) {
    if (!val.stakingContract || !/^0x[a-fA-F0-9]{40}$/.test(val.stakingContract)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['stakingContract'],
        message: 'Staking contract address is required when a staking amount > 0 is set',
      });
    }
  }

  // Amounts must be > 0
  const sellAmtStr = (val.sellAmount || '').trim();
  const buyAmtStr = (val.buyAmount || '').trim();
  const sellAmtNum = Number(sellAmtStr);
  const buyAmtNum = Number(buyAmtStr);
  if (!sellAmtStr || Number.isNaN(sellAmtNum) || sellAmtNum <= 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['sellAmount'], message: 'Sell amount must be greater than 0' });
  }
  if (!buyAmtStr || Number.isNaN(buyAmtNum) || buyAmtNum <= 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['buyAmount'], message: 'Buy amount must be greater than 0' });
  }

  // Timelock: release date must be in the future
  if (val.dealType === 'timelock') {
    const r = (val.releaseDate || '').trim();
    if (!r) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['releaseDate'], message: 'Release date is required for timelock deals' });
    } else {
      const ts = Date.parse(r);
      if (Number.isNaN(ts) || ts <= Date.now()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['releaseDate'], message: 'Release date must be in the future' });
      }
    }
  }

  // Vesting: require enabled + positive total and duration; cliff <= duration
  if (val.dealType === 'vesting') {
    if (!val.vestingEnabled) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['vestingEnabled'], message: 'Enable vesting for vesting deals' });
    }
    const totalStr = (val.vestingTotalAmount || '').trim();
    const totalNum = Number(totalStr);
    if (!totalStr || Number.isNaN(totalNum) || totalNum <= 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['vestingTotalAmount'], message: 'Vesting total amount must be > 0' });
    }
    const dur = val.vestingDuration || 0;
    const cliff = val.vestingCliff || 0;
    if (!dur || dur <= 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['vestingDuration'], message: 'Vesting duration must be > 0 days' });
    }
    if (cliff < 0 || cliff > dur) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['vestingCliff'], message: 'Cliff must be between 0 and duration' });
    }
  }
})

type DealCreationFormData = z.infer<typeof dealCreationSchema>

interface DealCreationFlowProps {
  orderId?: string
  initialSeller?: string
  initialBuyer?: string
  onDealCreated?: (dealAddress: string, txHash: string) => void
}

// Helper function to check admin status
const checkAdminStatus = async (
  address: string, 
  factoryAddress: string, 
  preClient: any
): Promise<{ isAuthorized: boolean; role: string; details: string }> => {
  try {
    // Check factory admin status
    const isFactoryAdmin = await preClient.readContract({
      abi: (factoryAbi as any).abi,
      address: factoryAddress,
      functionName: 'isFactoryAdmin',
      args: [address as `0x${string}`],
    }) as boolean

    if (isFactoryAdmin) {
      return { isAuthorized: true, role: 'factory_admin', details: 'Wallet is a factory admin' }
    }

    // Check super admin status
    const superAdmin = await preClient.readContract({
      abi: (factoryAbi as any).abi,
      address: factoryAddress,
      functionName: 'superAdmin',
      args: [],
    }) as `0x${string}`

    if (superAdmin && superAdmin.toLowerCase() === address.toLowerCase()) {
      return { isAuthorized: true, role: 'super_admin', details: 'Wallet is the super admin' }
    }

    return { 
      isAuthorized: false, 
      role: 'none', 
      details: `Wallet ${address} is not authorized. Super admin is ${superAdmin}` 
    }
  } catch (error) {
    return { 
      isAuthorized: false, 
      role: 'error', 
      details: `Failed to check admin status: ${error}` 
    }
  }
}

export default function DealCreationFlow({
  orderId = "",
  initialSeller = "",
  initialBuyer = "",
  onDealCreated
}: DealCreationFlowProps) {
  const [currentStep, setCurrentStep] = useState(1)

  const [createdDealAddress, setCreatedDealAddress] = useState<string>("")
  const [isCreating, setIsCreating] = useState(false)

  // Network selection (server-signed)
  const [chains, setChains] = useState<{ chainId: number; name: string }[]>([])
  const [selectedChainId, setSelectedChainId] = useState<number>(11155931)

  useEffect(() => {
    (async () => {
      try {
        const list = await adminGetChains()
        if (Array.isArray(list) && list.length) {
          setChains(list.map(c => ({ chainId: c.chainId, name: c.name })))
          setSelectedChainId(list.find(c => c.chainId === 11155931)?.chainId ?? list[0].chainId)
        } else {
          setChains([{ chainId: 11155931, name: 'Rise Testnet' }, { chainId: 97, name: 'BSC Testnet' }])
        }
      } catch {
        setChains([{ chainId: 11155931, name: 'Rise Testnet' }, { chainId: 97, name: 'BSC Testnet' }])
      }
    })()
  }, [])
  
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid }
  } = useForm<DealCreationFormData>({
    resolver: zodResolver(dealCreationSchema),
    defaultValues: {
      seller: initialSeller,
      buyer: initialBuyer,
      orderId,
      dealType: "immediate",
      vestingEnabled: false,
      stakingEnabled: false
    },
    mode: "onChange"
  })

  const watchedValues = watch()
  const { sellToken, buyToken, dealType, vestingEnabled, stakingEnabled } = watchedValues

  // Read token information
  const { data: sellTokenInfo } = useReadContract({
    address: sellToken as `0x${string}`,
    abi: erc20Abi.abi,
    functionName: 'symbol',
    chainId: selectedChainId,
    query: { enabled: isAddress(sellToken) }
  })
  const { data: sellDecimalsAuto } = useReadContract({
    address: sellToken as `0x${string}`,
    abi: erc20Abi.abi,
    functionName: 'decimals',
    chainId: selectedChainId,
    query: { enabled: isAddress(sellToken) }
  })

  const { data: buyTokenInfo } = useReadContract({
    address: buyToken as `0x${string}`,
    abi: erc20Abi.abi,
    functionName: 'symbol',
    chainId: selectedChainId,
    query: { enabled: isAddress(buyToken) }
  })
  const { data: buyDecimalsAuto } = useReadContract({
    address: buyToken as `0x${string}`,
    abi: erc20Abi.abi,
    functionName: 'decimals',
    chainId: selectedChainId,
    query: { enabled: isAddress(buyToken) }
  })

  const steps = [
    { id: 1, title: "Parties & Tokens", description: "Define who's trading what" },
    { id: 2, title: "Deal Terms", description: "Set timing and conditions" },
    { id: 3, title: "Review & Create", description: "Confirm and deploy contract" }
  ]

  const onSubmit = async (data: DealCreationFormData) => {
    // Prevent premature submission (e.g., Enter key) before final review step
    if (currentStep < 3) {
      setCurrentStep(Math.min(3, currentStep + 1))
      return
    }

    setIsCreating(true)
    
    try {
      // Convert amounts to wei (use on-chain decimals; fallback 18)
      const sellDec = (sellDecimalsAuto as number | undefined) ?? 18
      const buyDec = (buyDecimalsAuto as number | undefined) ?? 18
      const sellAmountWei = parseUnits(data.sellAmount, sellDec)
      const buyAmountWei = parseUnits(data.buyAmount, buyDec)

      // Preflight staking contract capability + decimals (read-only)
      let stakingRequirementWei = 0n
      let stakingContractAddr = (data.stakingEnabled && data.stakingContract)
        ? data.stakingContract as `0x${string}`
        : '0x0000000000000000000000000000000000000000'

      if (data.stakingEnabled && (data.stakingRequirement || '').trim() !== '' && data.stakingRequirement !== '0') {
        // We cannot easily verify interface without a public client here; defer strict validation to backend
        // But we still convert to wei using a best-effort decimals inference based on sell token when omitted
        let stakeDec = sellDec
        stakingRequirementWei = parseUnits(data.stakingRequirement!, stakeDec)
      }
      
      // Prepare vesting arguments - ensure correct types for smart contract
      let vestingAmountWei = 0n
      let vestingStartSec = 0
      let vestingDurationSec = 0
      let vestingCliffSec = 0
      
      if (data.vestingEnabled && data.vestingTotalAmount) {
        vestingAmountWei = parseUnits(data.vestingTotalAmount, sellDec)
        vestingStartSec = data.vestingStartDate ? 
          Math.floor(new Date(data.vestingStartDate).getTime() / 1000) : 
          Math.floor(Date.now() / 1000)
        vestingDurationSec = (data.vestingDuration || 0) * 24 * 60 * 60
        vestingCliffSec = (data.vestingCliff || 0) * 24 * 60 * 60
      }
      
      // Prepare release date
      const releaseDate = data.dealType === "timelock" && data.releaseDate ?
        Math.floor(new Date(data.releaseDate).getTime() / 1000) : 0

      // Submit to backend (server-signed)
      const res = await adminCreateDeal({
        chainId: selectedChainId,
        orderId: data.orderId,
        seller: data.seller,
        buyer: data.buyer,
        sellToken: data.sellToken,
        sellAmount: sellAmountWei.toString(),
        buyToken: data.buyToken,
        buyAmount: buyAmountWei.toString(),
        stakingContract: stakingContractAddr,
        stakingRequirement: stakingRequirementWei.toString(),
        releaseDate,
        vesting: data.vestingEnabled ? {
          totalAmount: vestingAmountWei.toString(),
          startDate: vestingStartSec,
          duration: vestingDurationSec,
          cliff: vestingCliffSec,
        } : {
          totalAmount: '0', startDate: 0, duration: 0, cliff: 0
        }
      })

      const dealAddr = (res as any)?.data?.data?.dealAddress || (res as any)?.data?.dealAddress || ''
      setCreatedDealAddress(dealAddr)
      toast.success("Deal created successfully!")
      
      if (onDealCreated) {
        onDealCreated(dealAddr, (res as any)?.data?.data?.txHash || (res as any)?.data?.txHash)
      }
      
      setCurrentStep(4) // Success step
      
    } catch (error: any) {
      console.error("Error creating deal:", {
        error,
        message: error?.message,
        shortMessage: error?.shortMessage,
        code: error?.code,
        cause: error?.cause
      })
      
      let desc = 'Unknown error occurred'
      
      if (error?.code === 4001 || /UserRejected/i.test(error?.name) || /rejected|denied/i.test(error?.shortMessage || error?.message)) {
        desc = 'Request cancelled in wallet. No transaction was sent.'
      } else if (error?.message?.includes('not authorized')) {
        desc = error.message + ' Please ensure your wallet is added as a factory admin.'
      } else if (error?.message?.includes('insufficient funds')) {
        desc = 'Insufficient funds to pay for gas fees.'
      } else if (error?.message?.includes('network')) {
        desc = 'Network error. Please check your connection and try again.'
      } else if (error?.message?.includes('execution reverted')) {
        desc = 'Transaction failed. Please check your permissions and parameters.'
      } else {
        desc = error?.shortMessage || error?.message || 'Unexpected error occurred'
      }
      
      toast.error("Failed to create deal", { description: desc })
    } finally {
      setIsCreating(false)
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            {/* Network Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Network & Parties
                </CardTitle>
                <CardDescription>
                  Choose the network and provide order and participant details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Network</Label>
                  <Select value={String(selectedChainId)} onValueChange={(v) => setSelectedChainId(Number(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {chains.map((c) => (
                        <SelectItem key={c.chainId} value={String(c.chainId)}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="orderId">Order ID *</Label>
                  <Input
                    id="orderId"
                    {...register("orderId")}
                    placeholder="Enter existing order ID"
                    className={errors.orderId ? "border-red-500" : ""}
                  />
                  {errors.orderId && (
                    <p className="text-sm text-red-500 mt-1">{errors.orderId.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="seller">Seller Address *</Label>
                  <Input
                    id="seller"
                    {...register("seller")}
                    placeholder="0x..."
                    className={errors.seller ? "border-red-500" : ""}
                  />
                  {errors.seller && (
                    <p className="text-sm text-red-500 mt-1">{errors.seller.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="buyer">Buyer Address *</Label>
                  <Input
                    id="buyer"
                    {...register("buyer")}
                    placeholder="0x..."
                    className={errors.buyer ? "border-red-500" : ""}
                  />
                  {errors.buyer && (
                    <p className="text-sm text-red-500 mt-1">{errors.buyer.message}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ArrowRightLeft className="h-5 w-5" />
                  Token Exchange
                </CardTitle>
                <CardDescription>
                  Define what tokens are being exchanged
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Seller Gives</Label>
                    <div className="space-y-2">
                      <Input
                        {...register("sellToken")}
                        placeholder="Token address (0x...)"
                        className={errors.sellToken ? "border-red-500" : ""}
                      />
                      <div className="flex gap-2">
                        <Input
                          {...register("sellAmount")}
                          placeholder="Amount"
                          className={errors.sellAmount ? "border-red-500" : ""}
                        />
                        {typeof sellDecimalsAuto === 'number' && (
                          <div className="text-xs text-muted-foreground self-center px-2 py-2 border rounded w-24 text-center">
                            {sellDecimalsAuto} dec
                          </div>
                        )}
                      </div>
                      {sellTokenInfo && (
                        <Badge variant="outline">{sellTokenInfo as string}</Badge>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Buyer Gives</Label>
                    <div className="space-y-2">
                      <Input
                        {...register("buyToken")}
                        placeholder="Token address (0x...)"
                        className={errors.buyToken ? "border-red-500" : ""}
                      />
                      <div className="flex gap-2">
                        <Input
                          {...register("buyAmount")}
                          placeholder="Amount"
                          className={errors.buyAmount ? "border-red-500" : ""}
                        />
                        {typeof buyDecimalsAuto === 'number' && (
                          <div className="text-xs text-muted-foreground self-center px-2 py-2 border rounded w-24 text-center">
                            {buyDecimalsAuto} dec
                          </div>
                        )}
                      </div>
                      {buyTokenInfo && (
                        <Badge variant="outline">{buyTokenInfo as string}</Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )

      case 2:
        return (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Deal Type & Timing
                </CardTitle>
                <CardDescription>
                  Choose how and when the deal executes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Deal Type</Label>
                  <Select 
                    value={dealType} 
                    onValueChange={(value) => setValue("dealType", value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="immediate">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4" />
                          Immediate - Execute when both parties deposit
                        </div>
                      </SelectItem>
                      <SelectItem value="timelock">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          Time-locked - Execute after specific date
                        </div>
                      </SelectItem>
                      <SelectItem value="vesting">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="h-4 w-4" />
                          Vesting - Gradual token release
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {dealType === "timelock" && (
                  <div>
                    <Label htmlFor="releaseDate">Release Date</Label>
                    <Input
                      id="releaseDate"
                      type="datetime-local"
                      {...register("releaseDate")}
                      min={new Date().toISOString().slice(0, 16)}
                    />
                  </div>
                )}

                {dealType === "vesting" && (
                  <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={vestingEnabled}
                        onCheckedChange={(checked) => setValue("vestingEnabled", checked)}
                      />
                      <Label>Enable Vesting Schedule</Label>
                    </div>

                    {vestingEnabled && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label>Total Vesting Amount</Label>
                            <Input
                              {...register("vestingTotalAmount")}
                              placeholder="Amount to vest"
                            />
                          </div>
                          <div>
                            <Label>Vesting Start Date</Label>
                            <Input
                              type="datetime-local"
                              {...register("vestingStartDate")}
                              min={new Date().toISOString().slice(0, 16)}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label>Vesting Duration (Days)</Label>
                            <Input
                              type="number"
                              {...register("vestingDuration", { valueAsNumber: true })}
                              placeholder="365"
                              min="1"
                            />
                          </div>
                          <div>
                            <Label>Cliff Period (Days)</Label>
                            <Input
                              type="number"
                              {...register("vestingCliff", { valueAsNumber: true })}
                              placeholder="30"
                              min="0"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Staking Requirements (Optional)
                </CardTitle>
                <CardDescription>
                  Require minimum staking balance for participants
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={stakingEnabled}
                    onCheckedChange={(checked) => setValue("stakingEnabled", checked)}
                  />
                  <Label>Require Staking</Label>
                </div>

                {stakingEnabled && (
                  <div className="space-y-4">
                    <div>
                      <Label>Staking Contract Address</Label>
                      <Input
                        {...register("stakingContract")}
                        placeholder="0x..."
                      />
                    </div>
                    <div>
                      <Label>Minimum Staking Amount</Label>
                      <Input
                        {...register("stakingRequirement")}
                        placeholder="100"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )

      case 3:
        return (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Review Deal Details</CardTitle>
                <CardDescription>
                  Please review all details before creating the deal
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h4 className="font-semibold">Parties</h4>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Seller:</span>
                        <br />
                        <code className="text-xs">{watchedValues.seller}</code>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Buyer:</span>
                        <br />
                        <code className="text-xs">{watchedValues.buyer}</code>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-semibold">Exchange</h4>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Seller gives:</span>
                        <br />
                        {watchedValues.sellAmount} {sellTokenInfo as string || "tokens"}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Buyer gives:</span>
                        <br />
                        {watchedValues.buyAmount} {buyTokenInfo as string || "tokens"}
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-semibold">Deal Terms</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Type:</span> {dealType}
                    </div>
                    {dealType === "timelock" && watchedValues.releaseDate && (
                      <div>
                        <span className="text-muted-foreground">Release:</span> {new Date(watchedValues.releaseDate).toLocaleString()}
                      </div>
                    )}
                    {vestingEnabled && (
                      <>
                        <div>
                          <span className="text-muted-foreground">Vesting Amount:</span> {watchedValues.vestingTotalAmount}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Duration:</span> {watchedValues.vestingDuration} days
                        </div>
                      </>
                    )}
                    {stakingEnabled && (
                      <div>
                        <span className="text-muted-foreground">Staking Required:</span> {watchedValues.stakingRequirement}
                      </div>
                    )}
                  </div>
                </div>

                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Once created, this deal cannot be modified. Both parties will need to deposit their tokens to activate the escrow.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </div>
        )

      case 4:
        return (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  Deal Created Successfully!
                </CardTitle>
                <CardDescription>
                  Your OTC deal contract has been deployed and is ready for use
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Deal Contract Address</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                      {createdDealAddress}
                    </code>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigator.clipboard.writeText(createdDealAddress)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                    >
                      <a
                        href={`https://explorer.testnet.riselabs.xyz/address/${createdDealAddress}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                </div>

                <Alert>
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Next Steps:</strong>
                    <br />
                    1. Share the contract address with both parties
                    <br />
                    2. Both parties need to approve token spending
                    <br />
                    3. Both parties call the deposit() function
                    <br />
                    4. Admin can then finalize the deal
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Progress Steps */}
      <div className="flex items-center justify-between">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center">
            <div className={`
              flex items-center justify-center w-8 h-8 rounded-full border-2 
              ${currentStep >= step.id 
                ? 'bg-primary border-primary text-primary-foreground' 
                : 'border-muted-foreground text-muted-foreground'
              }
            `}>
              {currentStep > step.id ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                step.id
              )}
            </div>
            <div className="ml-2 hidden sm:block">
              <div className="text-sm font-medium">{step.title}</div>
              <div className="text-xs text-muted-foreground">{step.description}</div>
            </div>
            {index < steps.length - 1 && (
              <div className={`
                w-12 h-0.5 mx-4 
                ${currentStep > step.id ? 'bg-primary' : 'bg-muted'}
              `} />
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        onKeyDown={(e) => {
          // Prevent Enter from prematurely submitting on steps 1-2
          if (e.key === 'Enter' && currentStep < 3) {
            e.preventDefault();
            if (isValid) setCurrentStep((s) => Math.min(3, s + 1));
          }
        }}
      >
        {renderStepContent()}

        {/* Navigation */}
        {currentStep < 4 && (
          <div className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
              disabled={currentStep === 1}
            >
              Previous
            </Button>
            
            {currentStep < 3 ? (
              <Button
                type="button"
                onClick={() => setCurrentStep(currentStep + 1)}
                disabled={!isValid}
              >
                Next
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  type="submit"
                  disabled={!isValid || isCreating}
                  className="min-w-[140px]"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Deal"
                  )}
                </Button>
              </div>
            )}
          </div>
        )}
      </form>
    </div>
  )
}