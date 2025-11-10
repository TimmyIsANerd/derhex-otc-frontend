"use client"

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import MyOrders from "@/components/my-orders";
import { useAuthStatus } from "@/hooks/use-auth-status";

export default function MyOrdersPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, isWalletConnected, isTelegramAuthenticated } = useAuthStatus();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/"); // Redirect to home or login page
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading || (!isTelegramAuthenticated && !isWalletConnected)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
        Loading authentication status...
      </div>
    ); // Or a loading spinner
  }

  if (!isWalletConnected) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white p-4">
        <h2 className="text-2xl font-bold mb-4">Wallet Not Connected</h2>
        <p className="text-gray-400 text-center mb-8">
          Please connect your wallet to access your orders.
        </p>
        {/* You might want to add a button here to open the wallet connect modal */}
      </div>
    );
  }

  return <MyOrders />;
}