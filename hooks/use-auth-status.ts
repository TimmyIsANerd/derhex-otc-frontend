"use client"

import { useAccount } from "wagmi";
import { useEffect, useState } from "react";
import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:1340";

interface AuthStatus {
  isAuthenticated: boolean;
  isWalletConnected: boolean;
  isLoading: boolean;
}

export const useAuthStatus = (): AuthStatus => {
  const { isConnected, isConnecting, isReconnecting } = useAccount();

  return {
    isAuthenticated: isConnected,
    isWalletConnected: isConnected,
    isLoading: isConnecting || isReconnecting,
  };
};
