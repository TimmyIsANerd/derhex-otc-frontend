"use client"

import React, { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useChainId, useSwitchChain } from "wagmi"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  ArrowLeft, 
  AlertCircle, 
  CheckCircle2,
  Clock,
  TrendingUp,
  Shield,
  Info,
  Plus,
  ArrowRightLeft
} from "lucide-react"
import DealCreationFlow from "@/components/deal-creation-flow"
import DealLifecycleManager from "@/components/deal-lifecycle-manager"
import { adminGetMe, type AdminMe } from "@/services/admin"
import { toast } from "sonner"
import { riseTestnet } from "@/lib/chains"
import { bscTestnet } from "wagmi/chains"
import dynamic from "next/dynamic"

export default function AdminCreateDealPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const chainId = useChainId()
  const { switchChainAsync } = useSwitchChain()
  
  const [me, setMe] = useState<AdminMe | null>(null)
  const [createdDealAddress, setCreatedDealAddress] = useState<string>("")
  const [activeTab, setActiveTab] = useState("create")
  const orderId = searchParams.get('orderId') || ""
  const seller = searchParams.get('seller') || ""
  const buyer = searchParams.get('buyer') || ""

  // Note: Server signs and submits transactions based on the selected network

  useEffect(() => {
    loadAdminInfo()
  }, [])

  const loadAdminInfo = async () => {
    try {
      const adminData = await adminGetMe()
      setMe(adminData)
    } catch (error) {
      console.error("Error loading admin info:", error)
    }
  }

  const handleDealCreated = (dealAddress: string, txHash: string) => {
    setCreatedDealAddress(dealAddress)
    setActiveTab("manage")
    toast.success("Deal created successfully!", {
      description: `Contract deployed at ${dealAddress.slice(0, 10)}...`
    })
  }

  const handleBackToDeals = () => {
    router.push("/admin/deals")
  }

  // Wallet connect removed for admin flows (server-signed)

  if (!me) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div>Loading...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={handleBackToDeals}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Deals
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Create OTC Deal</h1>
            <p className="text-muted-foreground">
              Set up a new escrow contract between two parties. Transactions are signed and submitted by the server.
            </p>
          </div>
        </div>
        <Badge variant={me.role === 'super' ? 'default' : 'secondary'}>
          {me.role === 'super' ? 'Super Admin' : 'Admin'}
        </Badge>
      </div>


      {/* Network Info */}
      <Card className={chainId === riseTestnet.id ? "border-green-500 bg-green-500/10" : chainId === bscTestnet.id ? "border-blue-500 bg-blue-500/10" : "border-amber-500 bg-amber-500/10"}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Current Network: {chainId === riseTestnet.id ? "Rise Testnet" : chainId === bscTestnet.id ? "BSC Testnet" : `Chain ID ${chainId}`}
          </CardTitle>
          <CardDescription className="text-foreground/80 font-medium">
            {chainId === riseTestnet.id && "✅ Connected to Rise Testnet - Ready to create deals"}
            {chainId === bscTestnet.id && "✅ Connected to BSC Testnet - Ready to create deals"}
            {chainId !== riseTestnet.id && chainId !== bscTestnet.id && "⚠️ Unsupported network - Please switch to Rise Testnet or BSC Testnet"}
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Admin Status Info */}
      <Card className="border-amber-500 bg-amber-500/10">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Wallet Authorization
          </CardTitle>
          <CardDescription className="text-foreground/80 font-medium">
            Your connected wallet must be added as a factory admin on the smart contract. 
            If you encounter "not authorized" errors, check the browser console for detailed authorization information.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Deal Types Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5" />
            Supported Deal Types
          </CardTitle>
          <CardDescription>
            Choose the right deal type for your use case
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 border rounded-lg hover:border-green-500 transition-colors bg-card">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <h4 className="font-semibold text-foreground">Immediate</h4>
              </div>
              <p className="text-sm text-foreground/70">
                Executes automatically when both parties deposit their tokens
              </p>
            </div>
            
            <div className="p-4 border rounded-lg hover:border-blue-500 transition-colors bg-card">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-5 w-5 text-blue-500" />
                <h4 className="font-semibold text-foreground">Time-locked</h4>
              </div>
              <p className="text-sm text-foreground/70">
                Executes after a specific date/time, even if both parties have deposited
              </p>
            </div>
            
            <div className="p-4 border rounded-lg hover:border-purple-500 transition-colors bg-card">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-5 w-5 text-purple-500" />
                <h4 className="font-semibold text-foreground">Vesting</h4>
              </div>
              <p className="text-sm text-foreground/70">
                Gradual token release over time with optional cliff period
              </p>
            </div>
            
            <div className="p-4 border rounded-lg hover:border-orange-500 transition-colors bg-card">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="h-5 w-5 text-orange-500" />
                <h4 className="font-semibold text-foreground">Staking Required</h4>
              </div>
              <p className="text-sm text-foreground/70">
                Requires minimum staking balance from participants
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="create" className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Create Deal
          </TabsTrigger>
          <TabsTrigger 
            value="manage" 
            disabled={!createdDealAddress}
            className="flex items-center gap-2"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Manage Deal
          </TabsTrigger>
        </TabsList>

        <TabsContent value="create" className="space-y-6">
          <DealCreationFlow 
            orderId={orderId}
            initialSeller={seller}
            initialBuyer={buyer}
            onDealCreated={handleDealCreated} 
          />
        </TabsContent>

        <TabsContent value="manage" className="space-y-6">
          {createdDealAddress ? (
            <div className="space-y-4">
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  Deal created successfully! You can now manage the deal lifecycle below.
                </AlertDescription>
              </Alert>
              
              <DealLifecycleManager 
                dealAddress={createdDealAddress as `0x${string}`}
                userRole="admin"
              />
            </div>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center space-y-4">
                  <ArrowRightLeft className="h-12 w-12 text-muted-foreground mx-auto" />
                  <div>
                    <h3 className="text-lg font-semibold">No Deal to Manage</h3>
                    <p className="text-muted-foreground">
                      Create a deal first to access the management interface.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>


      {/* Deal Flow Information */}
      <Card>
        <CardHeader>
          <CardTitle>Deal Execution Flow</CardTitle>
          <CardDescription>
            Understanding how deals progress from creation to completion
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-500 text-white text-base font-bold shrink-0">
                1
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-1">Deal Creation</h4>
                <p className="text-sm text-foreground/70">
                  Admin creates the deal contract with specified terms and participants
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-amber-500 text-white text-base font-bold shrink-0">
                2
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-1">Token Approval & Deposit</h4>
                <p className="text-sm text-foreground/70">
                  Both parties approve token spending and deposit their tokens into the escrow
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-4 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-purple-500 text-white text-base font-bold shrink-0">
                3
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-1">Admin Action</h4>
                <p className="text-sm text-foreground/70">
                  Admin finalizes the deal, releases time-locked funds, or approves vesting
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-4 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-green-500 text-white text-base font-bold shrink-0">
                4
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-1">Completion</h4>
                <p className="text-sm text-foreground/70">
                  Tokens are exchanged between parties (minus platform fees)
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}