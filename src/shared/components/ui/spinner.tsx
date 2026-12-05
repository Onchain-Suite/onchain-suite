import { Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { ICON_STROKE } from "@/components/common/hugeicon";

import { cn } from "@/lib/utils";

/**
 * A spinning loading glyph, the shadcn `Spinner` shape. The ReUI data grid
 * imports it from here; it is announced to screen readers as "Loading".
 */
export function Spinner({ className }: { className?: string }) {
  return (
    <HugeiconsIcon
      icon={Loading03Icon}
      strokeWidth={ICON_STROKE}
      role="status"
      aria-label="Loading"
      className={cn("size-4 animate-spin", className)}
    />
  );
}
