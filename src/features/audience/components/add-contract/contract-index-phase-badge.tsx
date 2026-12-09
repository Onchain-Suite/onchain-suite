import { Badge } from "@/components/reui/badge";

import type { ContractIndexPhase } from "@/audience/contracts";
import { PHASE_PRESENTATION } from "@/audience/utils/contract-index";

/** Pending, Backfilling, Live, Failed or Stopped, as a light badge. */
export function ContractIndexPhaseBadge({
  phase,
}: {
  phase: ContractIndexPhase;
}) {
  const { label, variant } = PHASE_PRESENTATION[phase];
  return (
    <Badge variant={variant} radius="full">
      {label}
    </Badge>
  );
}
