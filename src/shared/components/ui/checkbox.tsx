"use client";

import { MinusSignIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import type * as React from "react";

import { hugeicon } from "@/components/common/hugeicon";

import { cn } from "@/lib/utils";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const MinusIcon = hugeicon(MinusSignIcon, "MinusIcon");

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer group/checkbox border-input dark:bg-input/30 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary data-[state=checked]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground data-[state=indeterminate]:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 rounded-[4px] border shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none"
      >
        {/* text-current: a parent's "[&_svg]:text-…" (a command item) must
            not repaint the mark, or it vanishes on the primary fill. */}
        <CheckIcon
          className="size-3.5 text-current group-data-[state=indeterminate]/checkbox:hidden"
          aria-hidden="true"
        />
        <MinusIcon
          className="hidden size-3.5 text-current group-data-[state=indeterminate]/checkbox:block"
          aria-hidden="true"
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
