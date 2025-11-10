import { useAccount, useDisconnect } from "wagmi";
import { useEffect, useState } from "react";
import { loginWithWallet, logout as logoutUser } from "@/services/bot";

export default function useAuth() {
  const { isConnected, address } = useAccount();
  const { disconnect } = useDisconnect();
  const [isAuth, setIsAuth] = useState(false);
  const [telegramIdConnected, setTelegramIdConnected] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const login = async () => {
      if (isConnected && address) {
        try {
          const response = await loginWithWallet(address);
          if (response.status === 200) {
            setIsAuth(true);
            setTelegramIdConnected(response.data.telegramIdConnected);
          }
        } catch (error) {
          setIsAuth(false);
          setTelegramIdConnected(false);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };
    login();
  }, [isConnected, address]);

  const logout = () => {
    logoutUser().then(() => {
      disconnect();
      setIsAuth(false);
      setTelegramIdConnected(false);
    });
  };

  return { isAuth, telegramIdConnected, isVerified, setIsVerified, logout, loading };
}
