import { Badge } from "@/components/reui/badge";

import type { HealthTone } from "@/integrations/utils/developer";

type Variant =
  | "success-light"
  | "warning-light"
  | "destructive-light"
  | "secondary"
  | "info-light";

const VARIANT: Record<HealthTone | "info", Variant> = {
  success: "success-light",
  warning: "warning-light",
  error: "destructive-light",
  neutral: "secondary",
  info: "info-light",
};

export interface HealthBadgeProps {
  tone: HealthTone | "info";
  children: React.ReactNode;
  /** Adds the state dot before the label. */
  dot?: boolean;
}

/** A state in a word, on ReUI's light badge for that state. */
export function HealthBadge({ tone, children, dot = false }: HealthBadgeProps) {
  return (
    <Badge variant={VARIANT[tone]} radius="full">
      {dot ? (
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      ) : null}
      {children}
    </Badge>
  );
}
