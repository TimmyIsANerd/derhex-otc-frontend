export type ContractAddresses = {
  OTCDealFactory?: `0x${string}`
  StakingPoolContract?: `0x${string}`
}

// Known deployments per chain
// 11155931: Rise Testnet
// 97: BSC Testnet
export const CONTRACT_ADDRESSES: Record<number, ContractAddresses> = {
  11155931: {
    OTCDealFactory: "0xB1aA111Dd64477854B6eAc7bDb59bad4E2d9f4CD",
    StakingPoolContract: "0xdA531ddcADbE5fa17Bdd23220209199CE2a9a7dC",
  },
  97: {
    OTCDealFactory: "0xa51F9EfA181110116dD13Af266432AC755aEe8ba",
    StakingPoolContract: "0x3eE3DD39616C980763504167eC4519C2Ad0447Fa",
  },
}

export function getFactoryAddress(chainId: number): `0x${string}` | undefined {
  return CONTRACT_ADDRESSES[chainId]?.OTCDealFactory
}

export function getStakingPoolAddress(chainId: number): `0x${string}` | undefined {
  return CONTRACT_ADDRESSES[chainId]?.StakingPoolContract
}
