"use client"

import React, { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Plus, 
  Search, 
  ExternalLink, 
  Eye, 
  AlertCircle, 
  CheckCircle2,
  Clock,
  XCircle,
  Loader2
} from "lucide-react"
// Removed CreateDealModal import - now using dedicated page
import { adminListContacts, adminGetMe, adminGetDealDetails, adminGetAllDeals, type ContactRequest, type AdminMe } from "@/services/admin"
import { toast } from "sonner"

interface DealListItem {
  contractAddress: string
  orderId: string
  status: 'CREATED' | 'AWAITING_COUNTERPARTY_DEPOSIT' | 'BOTH_FUNDED' | 'COMPLETED' | 'CANCELED'
  seller: string
  buyer: string
  assetName?: string
  orderType?: string
  createdAt: string
  dealCreatedBy?: string
}

const statusConfig = {
  CREATED: { label: "Created", color: "bg-blue-500", icon: Clock },
  AWAITING_COUNTERPARTY_DEPOSIT: { label: "Awaiting Deposit", color: "bg-yellow-500", icon: Clock },
  BOTH_FUNDED: { label: "Both Funded", color: "bg-green-500", icon: CheckCircle2 },
  COMPLETED: { label: "Completed", color: "bg-emerald-500", icon: CheckCircle2 },
  CANCELED: { label: "Canceled", color: "bg-red-500", icon: XCircle },
}

export default function AdminDealsPage() {
  const router = useRouter()
  // Removed modal state - now using dedicated page
  const search = useSearchParams()
  const [searchTerm, setSearchTerm] = useState("")
  const [contacts, setContacts] = useState<ContactRequest[]>([])
  const [deals, setDeals] = useState<DealListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [me, setMe] = useState<AdminMe | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  // Removed modal opening logic - now using dedicated page

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [adminData, assignedContacts, closedContacts, myDeals] = await Promise.all([
        adminGetMe(),
        adminListContacts({ status: 'assigned', mine: true, limit: 100 }),
        adminListContacts({ status: 'closed', mine: true, limit: 100 }),
        adminGetAllDeals().catch(() => ({ deals: [] }))
      ])
      
      setMe(adminData)
      const mergedContacts = [...assignedContacts.data, ...closedContacts.data]
      setContacts(mergedContacts)
      
      // Extract deals from contacts that have dealAddress
      const dealsFromContacts: DealListItem[] = mergedContacts
        .filter(contact => contact.dealAddress)
        .map(contact => ({
          contractAddress: contact.dealAddress!,
          orderId: contact.orderId,
          status: 'CREATED' as const, // Default status; on-chain status available via subgraph route if needed
          seller: contact.partyA,
          buyer: contact.partyB || 'Unknown',
          assetName: 'Unknown Asset',
          orderType: 'Unknown',
          createdAt: contact.assignedAt || contact.createdAt,
          dealCreatedBy: contact.assignedAdminId
        }))
      
      // Map subgraph-derived "my deals" to DealListItem
      // The subgraph already has seller and buyer addresses
      const dealsFromSubgraph: DealListItem[] = await Promise.all(
        (myDeals?.deals || []).map(async (d: any) => {
          // Use seller and buyer from subgraph data directly
          let seller = d.seller || 'Unknown';
          let buyer = d.buyer || d.counterpartyAddress || 'Unknown';
          let assetName = 'Unknown Asset';
          let orderType = 'Unknown';
          
          // Only fetch additional details if we need asset name/order type
          if (d.orderId && d.orderId !== 'Unknown') {
            try {
              const details = await adminGetDealDetails(d.contractAddress);
              if (details?.data?.orderData) {
                assetName = details.data.orderData.assetName || assetName;
                orderType = details.data.orderData.orderType || orderType;
              }
            } catch (e) {
              console.warn(`Failed to fetch details for ${d.contractAddress}:`, e);
            }
          }
          
          return {
            contractAddress: d.contractAddress,
            orderId: d.id || d.orderId || 'Unknown',
            status: (d.onChainStatus || 'CREATED') as DealListItem['status'],
            seller,
            buyer,
            assetName,
            orderType,
            createdAt: d.date || new Date().toISOString(),
            dealCreatedBy: undefined as any,
            // carry chainId so explorer links can pick correct network
            // (type-cast via any at link site)
            ...(d.chainId ? { chainId: d.chainId } : {}),
          };
        })
      )

      // Merge and de-duplicate by contractAddress (prefer subgraph status if both)
      const byAddr = new Map<string, DealListItem>()
      for (const item of [...dealsFromContacts, ...dealsFromSubgraph]) {
        const key = item.contractAddress.toLowerCase()
        if (!byAddr.has(key)) byAddr.set(key, item)
        else {
          const existing = byAddr.get(key)!
          // prefer non-CREATED status if present
          const preferred = existing.status === 'CREATED' && item.status !== 'CREATED' ? item : existing
          byAddr.set(key, preferred)
        }
      }

      setDeals(Array.from(byAddr.values()))
    } catch (error) {
      console.error('Error loading data:', error)
      toast.error('Failed to load deals data')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateDeal = (orderId?: string) => {
    const params = new URLSearchParams()
    if (orderId) params.set('orderId', orderId)
    router.push(`/admin/deals/create?${params.toString()}`)
  }

  // Removed handleDealCreated - now handled by dedicated page

  const filteredDeals = deals.filter(deal => 
    deal.contractAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
    deal.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    deal.seller.toLowerCase().includes(searchTerm.toLowerCase()) ||
    deal.buyer.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (deal.assetName && deal.assetName.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const filteredContacts = contacts.filter(contact => 
    !contact.dealAddress && (
      contact.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.partyA.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (contact.partyB && contact.partyB.toLowerCase().includes(searchTerm.toLowerCase()))
    )
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading deals...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Deal Management</h1>
          <p className="text-muted-foreground">
            Create and manage OTC deal contracts
          </p>
        </div>
        <Button onClick={() => handleCreateDeal()} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Deal
        </Button>
      </div>


      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Search & Filter</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by contract address, order ID, or participant address..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Pending Contact Requests */}
      {filteredContacts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Assigned Contacts (No Deal Created)</CardTitle>
            <CardDescription>
              Contact requests assigned to you that don't have deals created yet
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredContacts.map((contact) => (
                <div
                  key={contact._id}
                  className="flex items-center justify-between p-4 border rounded-lg bg-muted/50"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Order: {contact.orderId}</Badge>
                      <Badge variant="secondary">{contact.status}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Party A: {contact.partyA}
                      {contact.partyB && ` • Party B: ${contact.partyB}`}
                    </div>
                    {(contact.partyAContact || contact.partyBContact) && (
                      <div className="text-xs text-muted-foreground">
                        {contact.partyAContact && (
                          <div>Party A Contact: <span className="font-mono">{contact.partyAContact}</span></div>
                        )}
                        {contact.partyBContact && (
                          <div>Party B Contact: <span className="font-mono">{contact.partyBContact}</span></div>
                        )}
                      </div>
                    )}
                    {contact.requesterMessage && (
                      <div className="text-xs text-muted-foreground italic truncate max-w-md">Message: {contact.requesterMessage}</div>
                    )}
                    <div className="text-xs text-muted-foreground">
                      Assigned: {new Date(contact.assignedAt || contact.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {contact.orderLink && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={contact.orderLink} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
                    <Button 
                      size="sm" 
                      onClick={() => handleCreateDeal(contact.orderId)}
                      className="gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Create Deal
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Existing Deals */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Active Deals</CardTitle>
          <CardDescription>
            OTC deals that have been created on-chain
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredDeals.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-muted-foreground mb-4">
                {searchTerm ? "No deals match your search criteria" : "No deals created yet"}
              </div>
              {!searchTerm && (
                <Button onClick={() => handleCreateDeal()} variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Your First Deal
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDeals.map((deal) => {
                const statusInfo = statusConfig[deal.status]
                const StatusIcon = statusInfo.icon
                
                return (
                  <div
                    key={deal.contractAddress}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">Order: {deal.orderId}</Badge>
                        <Badge className={`${statusInfo.color} text-white`}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusInfo.label}
                        </Badge>
                        {deal.assetName && deal.assetName !== 'Unknown Asset' && (
                          <Badge variant="secondary">{deal.assetName}</Badge>
                        )}
                      </div>
                      
                      <div className="text-sm space-y-1">
                        <div className="text-muted-foreground">
                          Contract: <code className="text-xs bg-muted px-1 py-0.5 rounded">{deal.contractAddress}</code>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Seller:</span>
                          <code className="text-xs bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded font-mono">
                            {deal.seller.startsWith('0x') ? `${deal.seller.slice(0, 6)}...${deal.seller.slice(-4)}` : deal.seller}
                          </code>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Buyer:</span>
                          <code className="text-xs bg-green-500/10 text-green-400 px-2 py-0.5 rounded font-mono">
                            {deal.buyer.startsWith('0x') ? `${deal.buyer.slice(0, 6)}...${deal.buyer.slice(-4)}` : deal.buyer}
                          </code>
                        </div>
                      </div>
                      
                      <div className="text-xs text-muted-foreground">
                        Created: {new Date(deal.createdAt).toLocaleString()}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                      >
                        <a
                          href={`${(deal as any).chainId === 97 ? 'https://testnet.bscscan.com/address' : 'https://explorer.testnet.riselabs.xyz/address'}/${deal.contractAddress}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/admin/deals/${deal.contractAddress}`)}
                        className="gap-2"
                      >
                        <Eye className="h-4 w-4" />
                        Manage
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create deal modal removed - now using dedicated page */}
    </div>
  )
}