import { useQuery } from "@tanstack/react-query";
import type { Address } from "viem";
import { usePublicClient, useChainId } from "wagmi";
import { FACTORY_ABI, FACTORY_ADDRESS } from "@/lib/contracts";

export function useDeal(address: Address) {
  const client = usePublicClient();
  const chainId = useChainId();
  const factory = FACTORY_ADDRESS[chainId];

  return useQuery({
    queryKey: ["deal", chainId, address],
    enabled: Boolean(client && factory && address),
    staleTime: 5_000,
    queryFn: async () => {
      return client!.readContract({
        address: factory,
        abi: FACTORY_ABI,
        functionName: "getDealSnapshot",
        args: [address],
      });
    },
  });
}