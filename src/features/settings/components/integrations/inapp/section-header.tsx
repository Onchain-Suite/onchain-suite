import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

interface SectionHeaderProps {
  title: string;
  description: string;
  toggleLabel: string;
  onToggle: () => void;
  children?: ReactNode;
}

const SectionHeader = ({
  title,
  description,
  toggleLabel,
  onToggle,
  children,
}: SectionHeaderProps) => (
  <div className="flex flex-col gap-4 rounded-xl border border-border/60 bg-background/60 p-4 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      {children}
    </div>
    <Button
      variant="outline"
      size="sm"
      className="shrink-0"
      type="button"
      onClick={onToggle}
    >
      {toggleLabel}
    </Button>
  </div>
);

export default SectionHeader;
