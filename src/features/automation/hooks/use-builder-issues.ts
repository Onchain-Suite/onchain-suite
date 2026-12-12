"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import type { AutomationWatchesResponse } from "@/automation/automation.service";
import type { Edge, Node } from "@/automation/types/flow-graph";
import {
  type BuilderIssue,
  buildLocalIssues,
  mergeIssues,
  summarizeIssues,
} from "@/automation/utils/builder-issues";
import {
  buildIssuesByNodeId,
  toIssueNodes,
} from "@/automation/utils/builder-nodes";
import {
  isBuilderInvalidError,
  parseBuilderErrorIssues,
  parseWatchState,
} from "@/automation/utils/server-issues";
import { requestErrorMessage } from "@/presend";

interface UseBuilderIssuesParams {
  nodes: Node[];
  edges: Edge[];
  graphKey: string;
  supportedNodeTypes: ReadonlySet<string>;
  /** The flow sends email but the org has no verified sender identity. */
  emailNeedsSender: boolean;
  watches: AutomationWatchesResponse | undefined;
  focusNode: (nodeId: string) => void;
}

/**
 * Everything the builder knows is wrong with the flow: the client-side
 * pre-flight, the backend's last verdict (labelled stale once a step changes)
 * and the published automation's watch state, merged into one list.
 */
export function useBuilderIssues({
  nodes,
  edges,
  graphKey,
  supportedNodeTypes,
  emailNeedsSender,
  watches,
  focusNode,
}: UseBuilderIssuesParams) {
  // The "to finish" list under the bar: opened from the bar, or by a check.
  const [issuesOpen, setIssuesOpen] = useState(false);
  // What the backend said about the graph, and the graph it said it about.
  // Kept separate from the local pre-flight so a stale verdict can be labelled
  // rather than silently trusted after the user edits a step.
  const [serverIssues, setServerIssues] = useState<BuilderIssue[]>([]);
  const [checkedGraphKey, setCheckedGraphKey] = useState<string | null>(null);
  // Watch state is about the PUBLISHED automation, not the draft graph, so it
  // is kept apart from the validation verdict: editing a step must not clear
  // "this trigger published but never subscribed", and re-validating must not
  // clear it either. The backend persists `watchesSkipped` on the automation,
  // so it survives a reload.
  const [watchIssues, setWatchIssues] = useState<BuilderIssue[]>([]);

  /**
   * Record what the backend said about this exact graph and point the user at
   * the first blocking step. `AUTOMATION_BUILDER_INVALID` arrives as a single
   * opaque line ("Automation builder graph is invalid") with the useful part in
   * `errors[]`, so anything we can attribute to a step goes in the issues panel
   * and the toast stays a one-line summary.
   */
  const recordServerIssues = useCallback(
    (parsed: BuilderIssue[]) => {
      setServerIssues(parsed);
      setCheckedGraphKey(graphKey);
      const firstBlocking = parsed.find(
        (issue) => issue.severity === "error" && issue.nodeId
      );
      if (firstBlocking?.nodeId) focusNode(firstBlocking.nodeId);
      return parsed.filter((issue) => issue.severity === "error");
    },
    [focusNode, graphKey]
  );

  /**
   * Turn a thrown request error into panel issues when it carries them, and
   * report it either way. Returns true when the failure was a graph rejection
   * we could explain in the panel.
   */
  const reportGraphError = useCallback(
    (error: unknown, fallback: string): boolean => {
      const parsed = parseBuilderErrorIssues(error);
      if (parsed.length > 0) {
        const blocking = recordServerIssues(parsed);
        toast.error(
          blocking.length > 0
            ? `Can't save yet - ${summarizeIssues(parsed)}`
            : "The graph was rejected - see the issue list above the canvas."
        );
        return true;
      }
      if (isBuilderInvalidError(error)) {
        // The backend rejected the graph but sent no per-step detail. Fall back
        // to the local pre-flight, which at least names the likely steps.
        toast.error(
          "This flow can't be saved yet - check the issue list above the canvas."
        );
        return true;
      }
      toast.error(requestErrorMessage(error, fallback));
      return false;
    },
    [recordServerIssues]
  );

  // Client-side pre-flight, recomputed on every graph change: the same checks
  // the backend runs, but attached to the step that failed them and available
  // before anything is sent. The backend stays the authority - its verdict is
  // merged over this one below.
  const localIssues = useMemo(
    () =>
      buildLocalIssues({
        nodes: toIssueNodes(nodes),
        edges: edges.map((e) => ({ source: e.source, target: e.target })),
        emailNeedsSender,
        supportedTypes: supportedNodeTypes,
      }),
    [edges, emailNeedsSender, nodes, supportedNodeTypes]
  );

  const serverVerdictStale =
    checkedGraphKey !== null && checkedGraphKey !== graphKey;

  // Live watch state, from the endpoint that knows about subscriptions the
  // reconciler dropped after a clean publish.
  const liveWatchIssues = useMemo(() => parseWatchState(watches), [watches]);
  // Watch issues describe the PUBLISHED automation, so they are not cleared by
  // a stale draft verdict - only by the next watch sync.
  const issues = useMemo(
    () =>
      mergeIssues(localIssues, [
        ...(serverVerdictStale ? [] : serverIssues),
        ...(liveWatchIssues.length > 0 ? liveWatchIssues : watchIssues),
      ]),
    [
      liveWatchIssues,
      localIssues,
      serverIssues,
      serverVerdictStale,
      watchIssues,
    ]
  );
  const errorIssues = useMemo(
    () => issues.filter((issue) => issue.severity === "error"),
    [issues]
  );
  const issuesByNodeId = useMemo(() => buildIssuesByNodeId(issues), [issues]);

  return {
    issues,
    errorIssues,
    issuesByNodeId,
    serverVerdictStale,
    issuesOpen,
    setIssuesOpen,
    setWatchIssues,
    recordServerIssues,
    reportGraphError,
  };
}

export type BuilderIssuesState = ReturnType<typeof useBuilderIssues>;
