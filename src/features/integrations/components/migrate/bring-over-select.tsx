"use client";

import { ArrowDown01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { useId, useState } from "react";

import { Icon } from "@/components/common";
import { Badge } from "@/components/reui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import type { BringOverSpec } from "@/integrations/types/bring-over";
import {
  pickedOptions,
  toggleAll,
  togglePick,
} from "@/integrations/utils/bring-over";

export interface BringOverSelectProps {
  /** The tool's name: "Migrate from Mailchimp". */
  name: string;
  spec: BringOverSpec;
  picks: string[];
  onChange: (picks: string[]) => void;
}

/**
 * What to bring across, as a multi-select: chips for what is picked, then a
 * list with Select all and a checkbox row each. What no importer reads yet
 * is listed too, disabled with a Soon badge, so nobody expects it. Built from
 * our Popover, Command and Checkbox with ReUI's Badge, after ReUI's
 * multi-select combobox (c-combobox-12): that one needs @base-ui/react.
 */
export function BringOverSelect({
  name,
  spec,
  picks,
  onChange,
}: BringOverSelectProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const chips = pickedOptions(spec, picks);
  const all = spec.options.every((o) => picks.includes(o.id));

  return (
    <div className="space-y-1.5">
      <p id={`${id}-label`} className="text-sm font-medium text-foreground">
        Migrate from {name}
      </p>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <div className="flex min-h-9 w-full items-start gap-1 rounded-md border border-input bg-background py-1 pr-1 pl-1.5 shadow-xs dark:bg-input/30">
            <ul
              aria-labelledby={`${id}-label`}
              className="flex min-w-0 flex-1 flex-wrap gap-1 py-0.5"
            >
              {chips.map((o) => {
                const locked = o.target.kind === "contacts";
                return (
                  <li key={o.id}>
                    <Badge variant="secondary" size="lg" className="pr-1">
                      {o.label}
                      {locked ? null : (
                        <button
                          type="button"
                          aria-label={`Remove ${o.label}`}
                          onClick={() =>
                            onChange(togglePick(spec, picks, o.id))
                          }
                          className="rounded-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          <Icon icon={Cancel01Icon} className="size-3" />
                        </button>
                      )}
                    </Badge>
                  </li>
                );
              })}
            </ul>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`Choose what to migrate from ${name}`}
                aria-haspopup="listbox"
                className="flex size-7 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <Icon icon={ArrowDown01Icon} className="size-4" />
              </button>
            </PopoverTrigger>
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) min-w-64 p-0"
        >
          <Command>
            <CommandList className="max-h-72">
              <CommandGroup>
                <CommandItem
                  value="select-all"
                  onSelect={() => onChange(toggleAll(spec, picks))}
                >
                  <Checkbox
                    checked={all}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="pointer-events-none"
                  />
                  Select all
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup>
                {spec.options.map((o) => {
                  const locked = o.target.kind === "contacts";
                  return (
                    <CommandItem
                      key={o.id}
                      value={o.id}
                      disabled={locked}
                      onSelect={() => onChange(togglePick(spec, picks, o.id))}
                      className="items-start data-[disabled=true]:opacity-100"
                    >
                      <Checkbox
                        checked={picks.includes(o.id)}
                        disabled={locked}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="pointer-events-none mt-0.5"
                      />
                      <span className="flex min-w-0 flex-col">
                        <span>{o.label}</span>
                        <span className="text-xs text-muted-foreground">
                          {o.hint}
                        </span>
                      </span>
                    </CommandItem>
                  );
                })}
                {spec.soon.map((s) => (
                  <CommandItem key={s.id} value={`soon-${s.id}`} disabled>
                    <Checkbox
                      checked={false}
                      disabled
                      tabIndex={-1}
                      aria-hidden="true"
                      className="pointer-events-none"
                    />
                    <span className="flex-1">{s.label}</span>
                    <Badge variant="outline" size="sm">
                      Soon
                    </Badge>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <p className="text-xs text-muted-foreground">
        Where people come from and what comes with them. You can fine-tune it
        after connecting.
      </p>
    </div>
  );
}
