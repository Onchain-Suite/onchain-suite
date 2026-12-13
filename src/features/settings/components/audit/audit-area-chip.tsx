import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface AuditAreaChipProps {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function AuditAreaChip({
  active,
  onClick,
  children,
}: AuditAreaChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        active
          ? "border-primary bg-primary/10 text-link"
          : "border-border text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}
