import { Badge } from "@/components/ui/badge";

import { isRuleSegment } from "@/features/audience/utils/segment-rules";

/**
 * "Rules" beside a list whose members are picked by its rules, so it reads
 * differently from a hand-picked list everywhere lists are shown.
 */
export function ListKindBadge({
  segment,
}: {
  segment: { criteria?: unknown };
}) {
  if (!isRuleSegment(segment)) return null;
  return (
    <Badge
      variant="secondary"
      className="ml-2 align-middle text-[11px] font-medium"
      title="Contacts join and leave this list on their own, by its rules"
    >
      Rules
    </Badge>
  );
}
