"use client"

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import OTCMarketplace from "@/components/otc-marketplace";
import { useAuthStatus } from "@/hooks/use-auth-status";
import LoadingSpinner from "@/components/ui/loading-spinner";

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, isLoading, isWalletConnected, isTelegramAuthenticated } = useAuthStatus();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/"); // Redirect to home or login page
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading || (!isTelegramAuthenticated && !isWalletConnected)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-purple-900/10 to-gray-900">
        <LoadingSpinner text="Loading authentication..." />
      </div>
    );
  }

  if (!isWalletConnected) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white p-4">
        <h2 className="text-2xl font-bold mb-4">Wallet Not Connected</h2>
        <p className="text-gray-400 text-center mb-8">
          Please connect your wallet to access the OTC Desk features.
        </p>
        {/* You might want to add a button here to open the wallet connect modal */}
      </div>
    );
  }

  return <OTCMarketplace />;
}
