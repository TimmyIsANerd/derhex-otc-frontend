import { useQuery } from "@tanstack/react-query";
import type { Address } from "viem";
import { usePublicClient, useChainId } from "wagmi";
import { FACTORY_ABI, FACTORY_ADDRESS } from "@/lib/contracts";

export function useDealsPage(addresses: Address[]) {
  const client = usePublicClient();
  const chainId = useChainId();
  const factory = FACTORY_ADDRESS[chainId];

  return useQuery({
    queryKey: ["deals-page", chainId, addresses],
    enabled: Boolean(client && factory && addresses.length > 0),
    staleTime: 10_000,
    queryFn: async () => {
      const contracts = addresses.map((deal) => ({
        address: factory,
        abi: FACTORY_ABI,
        functionName: "getDealSnapshot" as const,
        args: [deal],
      }));

      const { results } = await client!.multicall({
        contracts,
        allowFailure: true,
      });

      return results
        .map((r, i) => ({ address: addresses[i], ok: r.status === "success", data: r.status === "success" ? r.result : null }))
        .filter((x) => x.ok);
    },
  });
}