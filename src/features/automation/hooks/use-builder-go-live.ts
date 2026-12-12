import { useMemo } from "react";

import type { Node } from "@/automation/types/flow-graph";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import {
  collectEmailNodeIds,
  countTriggers,
  hasOnchainTriggerNode,
  triggerEventTypeOf,
} from "@/automation/utils/builder-nodes";
import { EMAIL_SAVE_BLOCKED_REASON, useEmailSaveBlock } from "@/presend";

interface UseBuilderGoLiveParams {
  nodes: Node[];
  errorIssues: BuilderIssue[];
}

/** What the go-live actions wait on: trigger facts, email save block, gate. */
export function useBuilderGoLive({
  nodes,
  errorIssues,
}: UseBuilderGoLiveParams) {
  const triggerEventType = useMemo(() => triggerEventTypeOf(nodes), [nodes]);
  const triggerCount = useMemo(() => countTriggers(nodes), [nodes]);
  const hasOnchainTrigger = useMemo(
    () => hasOnchainTriggerNode(nodes),
    [nodes]
  );
  // The hosted email editor reports when the backend refused to save a Send
  // Email step's design; until it clears, publishing would ship the previous
  // version, so the go-live actions wait.
  const emailNodeIds = useMemo(() => collectEmailNodeIds(nodes), [nodes]);
  const emailSaveBlock = useEmailSaveBlock(emailNodeIds);
  const saveBlockedReason = emailSaveBlock ? EMAIL_SAVE_BLOCKED_REASON : null;

  const stepCount = nodes.length;
  // A flow may go live only with a trigger, at least one step, NOTHING
  // half-configured, and a verified sender when it sends email - i.e. no
  // blocking issue left in the list.
  const canActivate =
    stepCount > 0 && triggerCount >= 1 && errorIssues.length === 0;

  return {
    triggerEventType,
    hasOnchainTrigger,
    emailSaveBlock,
    saveBlockedReason,
    stepCount,
    canActivate,
  };
}
