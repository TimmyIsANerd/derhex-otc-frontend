"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Plus, ExternalLink, CheckCircle2, AlertCircle, Loader2 } from "lucide-react"
import CreateDealModal from "@/components/create-deal-modal"
import { adminCloseContact, type ContactRequest } from "@/services/admin"
import { toast } from "sonner"

interface DealCreationIntegrationProps {
  contact: ContactRequest
  onDealCreated?: (dealAddress: string) => void
  onContactClosed?: () => void
}

export default function DealCreationIntegration({ 
  contact, 
  onDealCreated, 
  onContactClosed 
}: DealCreationIntegrationProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isClosingContact, setIsClosingContact] = useState(false)

  const handleDealCreated = async (dealAddress: string, txHash: string) => {
    setIsCreateModalOpen(false)
    setIsClosingContact(true)

    try {
      // Close the contact request with the deal address
      await adminCloseContact(contact._id, dealAddress)
      
      toast.success("Deal created and contact request closed successfully!")
      
      if (onDealCreated) {
        onDealCreated(dealAddress)
      }
      
      if (onContactClosed) {
        onContactClosed()
      }
    } catch (error: any) {
      console.error("Error closing contact:", error)
      toast.error("Deal created but failed to close contact request", {
        description: error.message
      })
    } finally {
      setIsClosingContact(false)
    }
  }

  const canCreateDeal = contact.status === 'assigned' && !contact.dealAddress

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Contact Request</span>
          <Badge variant={contact.status === 'assigned' ? 'default' : 'secondary'}>
            {contact.status}
          </Badge>
        </CardTitle>
        <CardDescription>
          Order ID: {contact.orderId}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-muted-foreground">Party A</div>
            <code className="text-xs">{contact.partyA}</code>
          </div>
          
          {contact.partyB && (
            <div>
              <div className="text-muted-foreground">Party B</div>
              <code className="text-xs">{contact.partyB}</code>
            </div>
          )}
          
          <div>
            <div className="text-muted-foreground">Created</div>
            <div>{new Date(contact.createdAt).toLocaleString()}</div>
          </div>
          
          {contact.assignedAt && (
            <div>
              <div className="text-muted-foreground">Assigned</div>
              <div>{new Date(contact.assignedAt).toLocaleString()}</div>
            </div>
          )}
        </div>

        {contact.dealAddress ? (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <span>Deal contract created: <code className="text-xs">{contact.dealAddress}</code></span>
              <Button variant="outline" size="sm" asChild>
                <a
                  href={`https://explorer.testnet.riselabs.xyz/address/${contact.dealAddress}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </AlertDescription>
          </Alert>
        ) : canCreateDeal ? (
          <div className="space-y-3">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                This contact request is ready for deal creation. Click the button below to create an on-chain escrow contract.
              </AlertDescription>
            </Alert>
            
            <div className="flex items-center gap-3">
              <Button 
                onClick={() => setIsCreateModalOpen(true)}
                disabled={isClosingContact}
                className="gap-2"
              >
                {isClosingContact ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Create Deal Contract
                  </>
                )}
              </Button>
              
              {contact.orderLink && (
                <Button variant="outline" size="sm" asChild>
                  <a href={contact.orderLink} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View Order
                  </a>
                </Button>
              )}
            </div>
          </div>
        ) : (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Cannot create deal: Contact request must be in 'assigned' status and not have an existing deal.
            </AlertDescription>
          </Alert>
        )}

        <CreateDealModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          orderId={contact.orderId}
          onSuccess={handleDealCreated}
        />
      </CardContent>
    </Card>
  )
}