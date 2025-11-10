"use client";

import { useAccount } from "wagmi";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { checkAuthStatus } from "@/services/bot";
import LoadingSpinner from "@/components/ui/loading-spinner";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isConnected } = useAccount();
  const router = useRouter();
  const [isTgAuthenticated, setIsTgAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkStatus = async () => {
      if (!isConnected) {
        try {
          const { isAuthenticated } = await checkAuthStatus();
          setIsTgAuthenticated(isAuthenticated);
        } catch (error) {
          setIsTgAuthenticated(false);
        }
      }
      setIsLoading(false);
    };

    checkStatus();
  }, [isConnected]);

  useEffect(() => {
    if (!isLoading && !isConnected && !isTgAuthenticated) {
      router.push("/");
    }
  }, [isLoading, isConnected, isTgAuthenticated, router]);

  if (isLoading || (!isConnected && !isTgAuthenticated)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-purple-900/10 to-gray-900">
        <LoadingSpinner text="Verifying session..." />
      </div>
    );
  }

  return <>{children}</>;
}

