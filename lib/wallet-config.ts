import { createConfig, http } from "wagmi"
import { mainnet, polygon, arbitrum, optimism, base, bscTestnet } from "wagmi/chains"
import { coinbaseWallet, metaMask, walletConnect } from "wagmi/connectors"
import { riseTestnet } from "@/lib/chains"

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "demo-project-id"

export const config = createConfig({
  autoConnect: true,
  chains: [riseTestnet, bscTestnet, mainnet, polygon, arbitrum, optimism, base],
  connectors: [
    metaMask(),
    coinbaseWallet({
      appName: "Derhex OTC",
      appLogoUrl: "/derhex-logo.png",
    }),
    walletConnect({
      projectId,
      metadata: {
        name: "Derhex OTC",
        description: "Secure over-the-counter cryptocurrency trading platform",
        url: "https://derhex.com",
        icons: ["/derhex-logo.png"],
      },
    }),
  ],
  transports: {
    [riseTestnet.id]: http("https://testnet.riselabs.xyz"),
    [bscTestnet.id]: http("https://bsc-testnet-rpc.publicnode.com"),
    [mainnet.id]: http(),
    [polygon.id]: http(),
    [arbitrum.id]: http(),
    [optimism.id]: http(),
    [base.id]: http(),
  },
})
