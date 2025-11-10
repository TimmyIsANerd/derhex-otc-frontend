"use client"

import React from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import DealCreationFlow from "@/components/deal-creation-flow"

interface CreateDealModalProps {
  isOpen: boolean
  onClose: () => void
  orderId?: string
  onSuccess?: (dealAddress: string, txHash: string) => void
}

export default function CreateDealModal({ isOpen, onClose, orderId = "", onSuccess }: CreateDealModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Deal</DialogTitle>
        </DialogHeader>
        <DealCreationFlow 
          orderId={orderId}
          onDealCreated={(dealAddress: string, txHash: string) => {
            onSuccess?.(dealAddress, txHash)
            onClose()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
