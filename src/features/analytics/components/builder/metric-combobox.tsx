"use client";

import { ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useId, useState } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { cn } from "@/lib/utils";

import type { CatalogItem, MetricId } from "@/analytics/contracts";

interface MetricComboboxProps {
  items: readonly CatalogItem[];
  value: MetricId;
  onChange: (metric: MetricId) => void;
}

/** The data points, grouped and searchable: a long list is found by typing. */
export function MetricCombobox({
  items,
  value,
  onChange,
}: MetricComboboxProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const groups = Array.from(new Set(items.map((i) => i.group)));
  const current = items.find((i) => i.id === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-label="Data"
          aria-expanded={open}
          aria-controls={listId}
          className="w-full justify-between font-normal sm:w-72"
        >
          <span className="truncate">{current?.label ?? "Choose data"}</span>
          <Icon icon={ArrowDown01Icon} className="size-4 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        id={listId}
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-72 p-0"
      >
        <Command>
          <CommandInput placeholder="Search data" />
          <CommandList>
            <CommandEmpty>No data point matches.</CommandEmpty>
            {groups.map((g) => (
              <CommandGroup key={g} heading={g}>
                {items
                  .filter((i) => i.group === g)
                  .map((i) => (
                    <CommandItem
                      key={i.id}
                      value={`${i.label} ${g}`}
                      onSelect={() => {
                        onChange(i.id);
                        setOpen(false);
                      }}
                    >
                      <span className="flex-1">{i.label}</span>
                      {i.missing.length > 0 ? (
                        <span className="text-xs text-muted-foreground">
                          needs setup
                        </span>
                      ) : null}
                      <Icon
                        icon={Tick02Icon}
                        className={cn("size-4", i.id !== value && "opacity-0")}
                      />
                    </CommandItem>
                  ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
