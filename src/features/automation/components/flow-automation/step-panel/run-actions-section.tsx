"use client";

import { FlashIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { ActionBox } from "./pick-field";
import type { StepPanelModel } from "@/automation/types/builder";

const BoltIcon = hugeicon(FlashIcon, "BoltIcon");

export interface RunActionsSectionProps {
  model: StepPanelModel;
}

/**
 * What a saved trigger can do right now: run the lending check instead of
 * waiting for its 30-minute schedule, or send a test event through it.
 */
export function RunActionsSection({ model }: RunActionsSectionProps) {
  const { selection } = model.step;
  const { mutations } = model;
  if (!selection.isTrigger || model.isNew) return null;

  if (selection.isDefiHealthTrigger) {
    return (
      <ActionBox
        title="Run now"
        body="Check every position immediately, ignoring the 30-minute schedule."
        actionLabel="Run now"
        busyLabel="Running…"
        busy={mutations.runHealthFactorMutation.isPending}
        icon={<BoltIcon aria-hidden="true" className="h-3.5 w-3.5" />}
        onAction={() => mutations.runHealthFactorMutation.mutate()}
      />
    );
  }

  return (
    <ActionBox
      title="Try it"
      body="Send a test event through this trigger to see the automation run. Nothing is sent to real contacts."
      actionLabel="Send a test event"
      busyLabel="Sending…"
      busy={mutations.runtimeTriggerMutation.isPending}
      onAction={() => mutations.runtimeTriggerMutation.mutate()}
    />
  );
}
