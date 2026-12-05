import { memo } from "react";

import { CursorArrowRaysIcon } from "@/audience/components/profile-detail/profile-detail-icons";

interface IntelligenceSegmentsCardProps {
  segments: string[];
}

export const IntelligenceSegmentsCard = memo(function IntelligenceSegmentsCard({
  segments,
}: IntelligenceSegmentsCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <CursorArrowRaysIcon className="h-5 w-5 text-info" aria-hidden="true" />
        <h3 className="text-sm font-medium text-foreground">
          Intelligence Segments
        </h3>
      </div>
      <div className="flex flex-wrap gap-2">
        {segments.map((seg) => (
          <span
            key={seg}
            className="rounded-full bg-info/10 px-3 py-1.5 text-xs font-medium text-info ring-1 ring-info/20"
          >
            {seg}
          </span>
        ))}
      </div>
    </div>
  );
});
