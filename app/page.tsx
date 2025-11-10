import dynamic from "next/dynamic";

const AuthScreen = dynamic(() => import("@/components/auth-screen"), { ssr: false });

const WalletProvider = dynamic(() => import("@/components/providers/wallet-provider"), { ssr: false });

export default function Home() {
  return (
    <WalletProvider>
      <AuthScreen />
    </WalletProvider>
  );
}
