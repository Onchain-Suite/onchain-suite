"use client";

import { useMemo, useRef } from "react";

import type { BuilderTab } from "@/automation/components/flow-automation/flow-canvas/builder-bar";
import type { Node } from "@/automation/types/flow-graph";
import { type PresendSteps, usePresendGate } from "@/presend";

interface UseBuilderPresendParams {
  nodes: Node[];
  labelForNode: (nodeId: string) => string;
  focusNode: (nodeId: string) => void;
  setActiveTab: (tab: BuilderTab) => void;
}

/**
 * The pre-send review's wiring: how it names a check's Send Email steps and
 * takes the user to one, and the flag that lets a publish pass its look on to
 * the "turn on" call that follows it.
 */
export function useBuilderPresend({
  nodes,
  labelForNode,
  focusNode,
  setActiveTab,
}: UseBuilderPresendParams) {
  // Guard before an automation goes live and starts enrolling contacts.
  const presendGate = usePresendGate();

  // A node id not on this canvas (deleted since the last save) gets no name,
  // so the review shows "Email step" with nowhere to go.
  const presendSteps = useMemo<PresendSteps>(
    () => ({
      nameOf: (nodeId) =>
        nodes.some((n) => n.id === nodeId) ? labelForNode(nodeId) : undefined,
      onGoTo: (nodeId) => {
        setActiveTab("builder");
        focusNode(nodeId);
      },
    }),
    [focusNode, labelForNode, nodes, setActiveTab]
  );
  // Set just before a draft's publish chains into "turn on": the publish
  // already reviewed the same content, so the status call skips its own look
  // (the call itself is still gated server-side).
  const statusPresendCoveredRef = useRef(false);

  return { presendGate, presendSteps, statusPresendCoveredRef };
}

export type BuilderPresend = ReturnType<typeof useBuilderPresend>;
