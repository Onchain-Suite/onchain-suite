import { hintForIssue } from "./builder-issues-hints";
import type {
  BuilderIssue,
  BuildLocalIssuesParams,
  LocalParams,
} from "./builder-issues-types";
import { nodeSetupIssue } from "./node-setup-issue";

/**
 * Client-side pre-flight. Runs on every graph change so the user sees *where*
 * the problem is while editing, instead of finding out on save. Deliberately
 * mirrors the backend's documented checks and reuses its codes; the backend
 * stays the authority.
 */
export const buildLocalIssues = (
  input: BuildLocalIssuesParams
): BuilderIssue[] => {
  const { nodes, edges, emailNeedsSender = false, supportedTypes } = input;
  const issues: BuilderIssue[] = [];
  const local = (
    code: string,
    message: string,
    extra: LocalParams = {}
  ): BuilderIssue => ({
    id: `local.${code}.${extra.nodeId ?? "graph"}`,
    severity: extra.severity ?? "error",
    code,
    ...(extra.nodeId ? { nodeId: extra.nodeId } : {}),
    message,
    hint: hintForIssue(code),
    source: "local",
  });

  if (nodes.length === 0) {
    return [local("EMPTY_FLOW", "This flow is empty")];
  }

  const triggers = nodes.filter((node) => node.isTrigger);
  if (triggers.length === 0) {
    issues.push(local("MISSING_TRIGGER", "This flow has no trigger"));
  }
  // Multiple triggers are allowed: a flow can start from any of several ways in
  // (OR-joined), so a second trigger is no longer flagged.
  if (triggers.length > 0 && nodes.length === triggers.length) {
    // Point the fix at the trigger: selecting it opens its panel and brings the
    // "+" that adds the first step into view, so the issue is clickable.
    issues.push(
      local("NO_ACTIONS", "The trigger has no steps after it", {
        nodeId: triggers[0].id,
      })
    );
  }

  const outgoingCount = new Map<string, number>();
  for (const edge of edges) {
    outgoingCount.set(edge.source, (outgoingCount.get(edge.source) ?? 0) + 1);
  }
  for (const node of nodes) {
    // A step the catalogs do not know can never be published, and no amount of
    // configuring it helps - report that instead of its missing fields.
    const wireType = (node.wireType ?? node.type ?? "").trim();
    if (
      supportedTypes &&
      supportedTypes.size > 0 &&
      wireType.length > 0 &&
      !supportedTypes.has(wireType)
    ) {
      issues.push(
        local(
          "UNSUPPORTED_NODE_TYPE",
          `${node.label} isn't a supported step type (${wireType})`,
          { nodeId: node.id }
        )
      );
      continue;
    }
    const setup = nodeSetupIssue(node, {
      outgoingEdgeCount: outgoingCount.get(node.id) ?? 0,
    });
    if (!setup) continue;
    issues.push(
      local(setup.code, `${node.label} - ${setup.message.toLowerCase()}`, {
        nodeId: node.id,
      })
    );
  }

  // Anything the trigger can't reach never runs. A warning, matching the
  // backend's own DISCONNECTED_NODES, which never blocks publish.
  const reachable = new Set(triggers.map((node) => node.id));
  const outgoing = new Map<string, string[]>();
  for (const edge of edges) {
    const list = outgoing.get(edge.source);
    if (list) list.push(edge.target);
    else outgoing.set(edge.source, [edge.target]);
  }
  const queue = [...reachable];
  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const next of outgoing.get(current) ?? []) {
      if (reachable.has(next)) continue;
      reachable.add(next);
      queue.push(next);
    }
  }
  if (triggers.length > 0) {
    for (const node of nodes) {
      if (reachable.has(node.id)) continue;
      issues.push(
        local(
          "DISCONNECTED_NODES",
          `${node.label} isn't connected to the trigger`,
          { nodeId: node.id, severity: "warning" }
        )
      );
    }
  }

  if (emailNeedsSender) {
    issues.push(
      local(
        "SENDER_NOT_VERIFIED",
        "No verified sending domain for the email step"
      )
    );
  }

  return issues;
};
