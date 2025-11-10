"use client";

import { useState } from "react";
import { useConnect, useAccount } from "wagmi";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FaWallet, FaSpinner, FaCheck } from "react-icons/fa";
import { toast } from "sonner";
import { adminLinkWallet } from "@/services/admin";

export default function AdminWalletConnectModal({ isOpen, onClose, onLinked }: { isOpen: boolean; onClose: () => void; onLinked?: () => Promise<void> | void; }) {
  const { connectors, connect, isPending } = useConnect();
  const { isConnected, address } = useAccount();
  const [isLinking, setIsLinking] = useState(false);
  const [isLinked, setIsLinked] = useState(false);

  const handleLinkWallet = async () => {
    if (!address) return;
    
    setIsLinking(true);
    try {
      await adminLinkWallet(address);
      setIsLinked(true);
      toast.success("Wallet linked successfully!");
      
      setTimeout(async () => {
        try {
          await onLinked?.();
        } catch (error) {
          console.error("Error calling onLinked:", error);
        }
        onClose();
      }, 1500);
    } catch (error: any) {
      console.error("Error linking wallet:", error);
      toast.error(error?.response?.data?.error || error?.message || "Failed to link wallet");
    } finally {
      setIsLinking(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-purple-500/20 text-white">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-space-grotesk">Connect Wallet</DialogTitle>
        </DialogHeader>
        <div className="py-4 space-y-4">
          {!isConnected ? (
            <div className="space-y-3">
              <p className="text-sm text-gray-400 text-center">Choose a wallet provider to connect.</p>
              <div className="grid grid-cols-1 gap-2">
                {connectors.map((c) => (
                  <button
                    key={c.uid}
                    disabled={isPending}
                    onClick={() => connect({ connector: c })}
                    className="flex items-center justify-center gap-2 rounded bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-500 disabled:opacity-60"
                  >
                    {isPending && <FaSpinner className="animate-spin" />}<FaWallet /> Connect with {c.name}
                  </button>
                ))}
              </div>
            </div>
          ) : isLinked ? (
            <div className="space-y-4 text-center">
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
                  <FaCheck className="text-white text-2xl" />
                </div>
              </div>
              <p className="text-green-400 font-space-grotesk font-semibold">
                Wallet Linked Successfully!
              </p>
              <p className="text-gray-300 font-space-grotesk text-sm">
                Your wallet {address?.slice(0,6)}...{address?.slice(-4)} is now linked to your admin account.
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-center">
              <p className="text-sm text-gray-400">Connected to <span className="text-white">{address?.slice(0,6)}...{address?.slice(-4)}</span></p>
              <p className="text-sm text-gray-400">Link this wallet to your admin account.</p>
              <button
                onClick={handleLinkWallet}
                disabled={isLinking}
                className="w-full px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-space-grotesk font-semibold transition-colors inline-flex items-center justify-center gap-2"
              >
                {isLinking ? <FaSpinner className="animate-spin" /> : <FaWallet />}
                {isLinking ? "Linking..." : "Link Wallet"}
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
