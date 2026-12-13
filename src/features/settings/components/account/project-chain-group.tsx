import { Tick02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { CommandGroup, CommandItem } from "@/components/ui/command";

import { cn } from "@/lib/utils";

import type { SupportedChain } from "@/settings/types/project-settings";

interface ProjectChainGroupProps {
  heading: string;
  chains: SupportedChain[];
  selected: string[];
  onToggle: (slug: string) => void;
}

/** One heading of the chain list (Mainnet or Testnet); nothing when empty. */
export function ProjectChainGroup({
  heading,
  chains,
  selected,
  onToggle,
}: ProjectChainGroupProps) {
  if (chains.length === 0) return null;
  return (
    <CommandGroup heading={heading}>
      {chains.map((chain) => (
        <CommandItem
          key={chain.slug}
          value={`${chain.label} ${chain.slug}`}
          onSelect={() => onToggle(chain.slug)}
        >
          <Icon
            icon={Tick02Icon}
            className={cn(
              "mr-2 h-4 w-4",
              selected.includes(chain.slug) ? "opacity-100" : "opacity-0"
            )}
          />
          {chain.label}
        </CommandItem>
      ))}
    </CommandGroup>
  );
}
