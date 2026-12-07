"use client";

import { WorkflowSquare10Icon } from "@hugeicons/core-free-icons";

import { LoopStartCard } from "../loop-start-card";
import { LOOP_ICON } from "@/automation/constants/new-loop";
import type { ProtocolTemplate } from "@/automation/data/protocol-templates";
import { standardLoopSummary } from "@/automation/data/standard-loops";

interface LoopGroupSectionProps {
  label: string;
  familyId: string;
  plays: readonly ProtocolTemplate[];
  /** The id of the Loop being created, if any. */
  pending: string | null;
  onStart: (play: ProtocolTemplate) => void;
}

/** One family of standard Loops under its heading. */
export function LoopGroupSection({
  label,
  familyId,
  plays,
  pending,
  onStart,
}: LoopGroupSectionProps) {
  return (
    <section
      aria-labelledby={`loops-${familyId}`}
      className="flex flex-col gap-2.5"
    >
      <h2
        id={`loops-${familyId}`}
        className="text-xs font-semibold tracking-[0.3px] text-ink-tertiary uppercase"
      >
        {label}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {plays.map((play) => (
          <LoopStartCard
            key={play.id}
            icon={LOOP_ICON[play.id] ?? WorkflowSquare10Icon}
            title={play.name}
            description={standardLoopSummary(play.id)}
            busy={pending === play.id}
            disabled={pending !== null}
            onClick={() => onStart(play)}
          />
        ))}
      </div>
    </section>
  );
}
