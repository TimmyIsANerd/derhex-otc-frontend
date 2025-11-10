import { useQuery } from "@tanstack/react-query";
import type { Address } from "viem";
import { usePublicClient, useChainId } from "wagmi";
import { FACTORY_ABI, FACTORY_ADDRESS, PAGE_SIZE } from "@/lib/contracts";

export function useDealAddresses(page: number) {
  const client = usePublicClient();
  const chainId = useChainId();
  const factory = FACTORY_ADDRESS[chainId];

  return useQuery({
    queryKey: ["deal-addresses", chainId, page],
    enabled: Boolean(client && factory),
    staleTime: 15_000,
    keepPreviousData: true,
    queryFn: async () => {
      const totalBig = await client!.readContract({
        address: factory,
        abi: FACTORY_ABI,
        functionName: "allDealsLength",
      });
      const total = Number(totalBig);

      if (total === 0) return { total, addresses: [] as Address[] };

      // newest-first window: [start, end)
      const endExclusive = total - page * PAGE_SIZE;
      const start = Math.max(0, endExclusive - PAGE_SIZE);
      const count = Math.max(0, endExclusive - start);
      if (count === 0) return { total, addresses: [] as Address[] };

      const addresses = (await client!.readContract({
        address: factory,
        abi: FACTORY_ABI,
        functionName: "getDeals",
        args: [BigInt(start), BigInt(count)],
      })) as Address[];

      // show newest first
      addresses.reverse();
      return { total, addresses };
    },
  });
}