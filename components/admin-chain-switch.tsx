"use client"

import { useMemo } from "react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { useAccount, useChainId, useSwitchChain } from "wagmi"
import { riseTestnet } from "@/lib/chains"
import { bscTestnet } from "wagmi/chains"
import { ChevronDown } from "lucide-react"

const SUPPORTED = [riseTestnet, bscTestnet] as const

export default function AdminChainSwitch() {
  const chainId = useChainId()
  const { isConnected } = useAccount()
  const { chains, switchChainAsync, isPending } = useSwitchChain()

  const items = useMemo(() => {
    const byId = new Map(chains.map(c => [c.id, c]))
    return SUPPORTED.map(c => byId.get(c.id) || c)
  }, [chains])

  const current = items.find(c => c.id === chainId)

  const onSelect = async (id: number) => {
    try {
      await switchChainAsync({ chainId: id })
    } catch (e) {
      // silently ignore; wagmi surfaces error via connector
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="px-3 text-xs">
          {current ? current.name : "Select Chain"}
          <ChevronDown className="ml-2 h-3 w-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {items.map((c) => (
          <DropdownMenuItem
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={c.id === chainId ? "text-white bg-gray-800" : ""}
          >
            {c.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
