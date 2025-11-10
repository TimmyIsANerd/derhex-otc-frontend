import type { Address } from "viem";

export const CHAIN_ID = {
  BSC_TESTNET: 97,
  RISE_TESTNET: 11155931,
} as const;

export const PAGE_SIZE = 10;

export const FACTORY_ADDRESS: Record<number, Address> = {
  [CHAIN_ID.BSC_TESTNET]: process.env.NEXT_PUBLIC_BSC_FACTORY_ADDRESS as Address,
  [CHAIN_ID.RISE_TESTNET]: process.env.NEXT_PUBLIC_RISE_FACTORY_ADDRESS as Address,
};

export const FACTORY_ABI = [
  {
    type: "function",
    name: "allDealsLength",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "getDeals",
    stateMutability: "view",
    inputs: [
      { name: "start", type: "uint256" },
      { name: "count", type: "uint256" },
    ],
    outputs: [{ type: "address[]" }],
  },
  {
    type: "function",
    name: "getDealSnapshot",
    stateMutability: "view",
    inputs: [{ name: "deal", type: "address" }],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "seller", type: "address" },
          { name: "buyer", type: "address" },
          { name: "sellToken", type: "address" },
          { name: "sellAmount", type: "uint256" },
          { name: "buyToken", type: "address" },
          { name: "buyAmount", type: "uint256" },
          { name: "feeCollector", type: "address" },
          { name: "feeBps", type: "uint256" },
          { name: "admin", type: "address" },
          { name: "orderId", type: "string" },
          { name: "status", type: "uint8" },
          { name: "sellerDeposited", type: "bool" },
          { name: "buyerDeposited", type: "bool" },
          { name: "stakingContract", type: "address" },
          { name: "stakingRequirement", type: "uint256" },
          { name: "releaseDate", type: "uint256" },
          { name: "vestingActive", type: "bool" },
          { name: "vestingTotal", type: "uint256" },
          { name: "vestingStart", type: "uint256" },
          { name: "vestingDuration", type: "uint256" },
          { name: "vestingCliff", type: "uint224" },
          { name: "vestingReleased", type: "uint256" },
          { name: "adminApproved", type: "bool" },
        ],
      },
    ],
  },
] as const;

export const STAKING_POOL_ADDRESS = "0xdA531ddcADbE5fa17Bdd23220209199CE2a9a7dC" as const;
export const TOKEN_SELL_ADDRESS = "0x4DC51123C40fdf2eAb13DEbfb88e1FC30a1c1903" as const;
export const TOKEN_BUY_ADDRESS = "0x6AEBba58691C4Fa40582afc75404E2edd1aa263d" as const;
export const TOKEN_STK_ADDRESS = "0x7A90A2ad80f5f8489a780b907e317b9a9a103706" as const;

