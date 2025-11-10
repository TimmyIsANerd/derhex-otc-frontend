import { type Chain } from "wagmi/chains"

export const riseTestnet: Chain = {
  id: 11155931,
  name: "Rise Testnet",
  nativeCurrency: { name: "Rise", symbol: "RISE", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://testnet.riselabs.xyz"] },
    public: { http: ["https://testnet.riselabs.xyz"] },
  },
  blockExplorers: {
    default: { name: "Rise Explorer", url: "https://explorer.testnet.riselabs.xyz" },
  },
  contracts: {
    multicall3: {
      address: "0xcA11bde05977b3631167028862bE2a173976CA11" as `0x${string}`,
    },
  },
  testnet: true,
}

