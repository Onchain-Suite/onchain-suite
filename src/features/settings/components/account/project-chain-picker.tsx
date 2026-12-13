import { UnfoldMoreIcon } from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";

import { Icon } from "@/components/common";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandList,
} from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { cn } from "@/lib/utils";

import { ProjectChainChips } from "./project-chain-chips";
import { ProjectChainGroup } from "./project-chain-group";
import type { SupportedChain } from "@/settings/types/project-settings";
import { partitionChains } from "@/settings/utils/chain-partition";
import { chainSelectionLabel } from "@/settings/utils/project-form";

interface ProjectChainPickerProps {
  chains: SupportedChain[];
  chainLabel: (slug: string) => string;
  selected: string[];
  onToggle: (slug: string) => void;
}

export function ProjectChainPicker({
  chains,
  chainLabel,
  selected,
  onToggle,
}: ProjectChainPickerProps) {
  const [open, setOpen] = useState(false);
  const groups = useMemo(() => partitionChains(chains), [chains]);

  return (
    <div className="space-y-2">
      <Label>Primary chains</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            className="flex h-10 w-full items-center justify-between rounded-lg border border-border bg-background px-3 text-sm text-foreground transition-colors hover:bg-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className={cn(selected.length === 0 && "text-muted-foreground")}
            >
              {chainSelectionLabel(selected, chainLabel)}
            </span>
            <Icon
              icon={UnfoldMoreIcon}
              className="ml-2 h-4 w-4 shrink-0 text-muted-foreground"
            />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) p-0"
        >
          <Command>
            <CommandInput placeholder="Search chains…" />
            <CommandList>
              <CommandEmpty>No chains found.</CommandEmpty>
              <ProjectChainGroup
                heading="Mainnet"
                chains={groups.mainnet}
                selected={selected}
                onToggle={onToggle}
              />
              <ProjectChainGroup
                heading="Testnet"
                chains={groups.testnet}
                selected={selected}
                onToggle={onToggle}
              />
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <ProjectChainChips
        selected={selected}
        chainLabel={chainLabel}
        onToggle={onToggle}
      />
    </div>
  );
}
