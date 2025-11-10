"use client"

import React, { useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useChainId, useSwitchChain } from "wagmi"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import DealCreationFlow from "@/components/deal-creation-flow"
import { toast } from "sonner"
import { riseTestnet } from "@/lib/chains"
import { bscTestnet } from "wagmi/chains"

export default function CreateDealPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const chainId = useChainId()
  const { switchChainAsync } = useSwitchChain()
  
  const orderId = searchParams.get('orderId') || ""
  const seller = searchParams.get('seller') || ""
  const buyer = searchParams.get('buyer') || ""

  // Note: Removed automatic chain switching to allow users to choose their network

  const handleDealCreated = (dealAddress: string, txHash: string) => {
    toast.success("Deal created successfully!", {
      description: `Contract deployed at ${dealAddress.slice(0, 10)}...`
    })
    
    // Navigate back to deals page or to the specific deal
    router.push(`/dashboard/deals?created=${dealAddress}`)
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Create New Deal</h1>
          <p className="text-muted-foreground">
            Deploy a new OTC deal contract on Rise Testnet
          </p>
        </div>
      </div>

      {/* Network Info */}
      <Card className={chainId === riseTestnet.id ? "border-green-200 bg-green-50/50" : chainId === bscTestnet.id ? "border-blue-200 bg-blue-50/50" : "border-amber-200 bg-amber-50/50"}>
        <CardHeader className="pb-3">
          <CardTitle className={`text-sm font-medium ${chainId === riseTestnet.id ? "text-green-900" : chainId === bscTestnet.id ? "text-blue-900" : "text-amber-900"}`}>
            Current Network: {chainId === riseTestnet.id ? "Rise Testnet" : chainId === bscTestnet.id ? "BSC Testnet" : `Chain ID ${chainId}`}
          </CardTitle>
          <CardDescription className={chainId === riseTestnet.id ? "text-green-700" : chainId === bscTestnet.id ? "text-blue-700" : "text-amber-700"}>
            {chainId === riseTestnet.id && "✅ Connected to Rise Testnet - Ready to create deals"}
            {chainId === bscTestnet.id && "✅ Connected to BSC Testnet - Ready to create deals"}
            {chainId !== riseTestnet.id && chainId !== bscTestnet.id && "⚠️ Unsupported network - Please switch to Rise Testnet or BSC Testnet"}
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Admin Status Info */}
      <Card className="border-amber-200 bg-amber-50/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-amber-900">
            Admin Authorization Required
          </CardTitle>
          <CardDescription className="text-amber-700">
            Only factory admins and super admins can create deals. If you encounter authorization errors, 
            please contact the platform administrator to add your wallet as a factory admin.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Deal Creation Form */}
      <DealCreationFlow
        orderId={orderId}
        initialSeller={seller}
        initialBuyer={buyer}
        onDealCreated={handleDealCreated}
      />
    </div>
  )
}