import { nodeSetupIssue } from "./node-setup-issue";

export {
  type NodeSetupIssue,
  nodeSetupIssue,
  parseDurationToSeconds,
  parseHealthFactorThreshold,
} from "./node-setup-issue";

/**
 * Backend error code returned by `PUT /automations/{id}/builder` and
 * `POST /automations/{id}/publish` when the graph can't be saved or published.
 * Its `message` is the useless "Automation builder graph is invalid" - the
 * actionable part is the `errors` / `warnings` arrays that ride along with it,
 * which is what this module digs out.
 */
export const AUTOMATION_BUILDER_INVALID = "AUTOMATION_BUILDER_INVALID";

export interface ApiErrorFields {
  code?: string;
  /** `error.details` from the response envelope. */
  details?: unknown;
  /** The whole response body, so issue arrays hung off any level are reachable. */
  body?: unknown;
}

/** An Error carrying the backend's structured error fields. */
export type ApiError = Error & ApiErrorFields;

/** Attach `code`/`details`/`body` to an Error so callers can branch on them. */
export const withApiErrorFields = (
  error: Error,
  fields: ApiErrorFields
): ApiError => Object.assign(error, fields);

export type BuilderIssueSeverity = "error" | "warning";

export interface BuilderIssue {
  /** Stable React key. */
  id: string;
  severity: BuilderIssueSeverity;
  /** Backend code, or a `local.*` code for a client-side pre-flight check. */
  code: string;
  /** The step this issue belongs to; absent for whole-flow issues. */
  nodeId?: string;
  /** Where in `settings` a goal/exit-rule issue points, e.g. `settings.goal.windowDays`. */
  path?: string;
  /** What is wrong, in plain language. */
  message: string;
  /** How to fix it. */
  hint?: string;
  source: "local" | "server";
}

/** Minimal node shape the pre-flight checks need - keeps this module free of
 *  ReactFlow types so it stays unit-testable. */
export interface IssueGraphNode {
  id: string;
  /** ReactFlow renderer key or canonical backend type. */
  type?: string;
  label: string;
  isTrigger: boolean;
  /** Canonical trigger type (`onchain_event`, `swap_completed`, …) when this is
   *  a trigger - presets imply their own event, the generic one does not. */
  triggerType?: string;
  /** The node's config blob, inspected against the backend's own rules. */
  data?: unknown;
  /** The type the BACKEND will see, when it differs from the canvas renderer
   *  key - checked against the catalogs. */
  wireType?: string;
}

export interface IssueGraphEdge {
  source: string;
  target: string;
}

const normalize = (value: string) =>
  value.toLowerCase().replace(/[\s-]+/g, "_");

/**
 * "INVALID_EMAIL_CONFIG" → "Invalid email config". Only used when the backend
 * sent a code with no message.
 */
export const humanizeIssueCode = (code: string): string => {
  const words = normalize(code).split("_").filter(Boolean);
  if (words.length === 0) return "";
  const sentence = words.join(" ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
};

/**
 * Fix-it copy per issue code. These are the EXACT codes the backend throws
 * (docs/backend.md, "Automation builder issue codes"): match on the code, never
 * on the message, since messages are prose and get reworded. An unknown code
 * falls through to the token rules below - and then to no hint, never a wrong
 * one.
 */
const ISSUE_HINTS: Record<string, string> = {
  // Node-scoped errors - each carries a nodeId, so the panel can jump to it.
  UNSUPPORTED_NODE_TYPE:
    "This step type is not in the trigger or action catalog. Delete it and add a current one from the left panel.",
  INVALID_EMAIL_CONFIG:
    "Open the step and pick an email template (or write an inline body).",
  INVALID_EMAIL_SUBJECT: "Open the step and write a subject line.",
  INVALID_EMAIL_RECIPIENTS:
    "This step sends to a wallet list but the list is empty. Add wallets, or switch it back to the triggering wallet.",
  INVALID_WAIT_CONFIG:
    "Open the step and set a duration - the runtime needs a positive number of seconds, minutes, or days.",
  INVALID_BRANCH_CONFIG:
    "A branch needs both paths wired up. Connect the Yes and the No handle to a step.",
  INVALID_WEBHOOK_CONFIG: "Open the step and add the URL to POST to.",
  INVALID_TAG_CONFIG: "Open the step and choose at least one tag.",
  INVALID_DEFI_POOL:
    "Open the trigger and paste the lending pool address to read positions from.",
  INVALID_DEFI_THRESHOLD:
    "Open the trigger and set the health-factor level to fire below - 1.0 is the liquidation line.",
  INVALID_CAMPAIGN_DISPATCH_CONFIG:
    "Open the step and choose the campaign to dispatch.",
  INVALID_CAMPAIGN_RECIPIENTS:
    "This dispatch sends to a wallet list but the list is empty. Add wallets, or switch it back to the triggering wallet.",
  INVALID_INAPP_RECIPIENTS:
    "This push sends to a wallet list but the list is empty. Add wallets, or switch it back to the triggering wallet.",

  // Steps on the contact's own data (field-changed trigger, waits, paths).
  FIELD_TRIGGER_KEY_MISSING: "Open the trigger and pick the field to watch.",
  FIELD_TRIGGER_VALUE_MISSING:
    "Open the trigger and type the value the change is about.",
  FIELD_TRIGGER_KEY_UNDEFINED:
    "Define this field in Settings, Contact fields, or pick one that exists.",
  WAIT_EVENT_MISSING: "Open the wait and pick the event it waits for.",
  WAIT_DURATION_TOO_LONG:
    "Shorten the wait: up to 90 days for an event, 365 for a fixed time.",
  WAIT_FILTER_UNSUPPORTED:
    "Built-in events carry no properties. Remove the filter, or wait for one of your own events.",
  BRANCH_CONDITION_MISSING: "Open the If / else and add a rule to the path.",
  BRANCH_TARGET_MISSING:
    "Put a step on the Yes path, or choose where the path goes.",

  // Graph-scoped errors - no nodeId, deliberately: they are about the graph.
  EMPTY_FLOW: "Drag a trigger from the left panel onto the canvas to start.",
  MISSING_TRIGGER:
    "Every flow starts with one trigger. Add one from the left panel, then connect it to the first step.",
  INVALID_EDGE:
    "A connection points at a step that is no longer in the flow. Delete the line and draw it again.",

  // Warnings - these never block publishing.
  DISCONNECTED_NODES:
    "Nothing reaches these steps, so they will never run. Connect them to the flow, or delete them.",

  // Watch-registration skips (publish response). The graph published fine, but
  // this trigger is subscribed to nothing and will never fire.
  WATCH_NO_CHAIN: "Open the trigger and choose the chain to watch.",
  WATCH_NO_ADDRESS:
    "Open the trigger and choose (or paste) the contract address to watch.",
  WATCH_NO_EVENT:
    "Open the trigger and pick the event to watch, or paste the contract ABI.",
  WATCH_EVENT_NOT_IN_ABI:
    "The chosen event is not in this contract's ABI. Pick one of its real events.",
  WATCH_EVENT_AMBIGUOUS:
    "This ABI has several events. Open the trigger and pick the one to watch.",
  WATCH_EVENT_UNREADABLE:
    "The ABI or event signature would not parse. Paste the contract ABI again.",
  WATCH_ACTOR_REQUIRED:
    "This event names no wallet, so an email or push has nobody to go to. Paste the ABI so the recipient can be decoded, or use a webhook step instead.",

  WATCH_NOT_REGISTERED:
    "This automation was published before watch registration existed. Publish it again to subscribe the trigger.",
  WATCH_FAILED:
    "The subscription could not be established. Check the chain and contract, then publish again.",
  WATCH_DRAINING:
    "Nothing binds this watch any more - it is being released. Publish again to re-subscribe.",

  // Local pre-flight codes with no backend equivalent.
  MULTIPLE_TRIGGERS:
    "An automation has a single entry point. Delete the extra triggers.",
  NO_ACTIONS: "Add at least one action under the trigger.",
  INVALID_INAPP_CONFIG: "Open the step and write the push title and body.",
  INVALID_LIST_CONFIG: "Open the step and choose the list to add contacts to.",
  SENDER_NOT_VERIFIED:
    "Verify a sending domain in Settings - Gmail and Outlook reject unauthenticated senders.",
};

/**
 * Last-resort matching for a code we have never seen (the backend can add one
 * before this table catches up). Matches on tokens in the code, and gives up
 * rather than guessing when nothing fits.
 */
const FALLBACK_HINT_RULES: {
  when: (tokens: string) => boolean;
  hint: string;
}[] = [
  {
    when: (t) => t.includes("trigger") && t.includes("missing"),
    hint: ISSUE_HINTS.MISSING_TRIGGER,
  },
  { when: (t) => t.includes("empty"), hint: ISSUE_HINTS.EMPTY_FLOW },
  {
    when: (t) => t.includes("subject"),
    hint: ISSUE_HINTS.INVALID_EMAIL_SUBJECT,
  },
  { when: (t) => t.includes("email"), hint: ISSUE_HINTS.INVALID_EMAIL_CONFIG },
  {
    when: (t) => t.includes("wait") || t.includes("delay"),
    hint: ISSUE_HINTS.INVALID_WAIT_CONFIG,
  },
  {
    when: (t) => t.includes("branch"),
    hint: ISSUE_HINTS.INVALID_BRANCH_CONFIG,
  },
  {
    when: (t) => t.includes("webhook"),
    hint: ISSUE_HINTS.INVALID_WEBHOOK_CONFIG,
  },
  { when: (t) => t.includes("tag"), hint: ISSUE_HINTS.INVALID_TAG_CONFIG },
  {
    when: (t) => t.includes("defi") || t.includes("pool"),
    hint: ISSUE_HINTS.INVALID_DEFI_POOL,
  },
  {
    when: (t) => t.includes("campaign") || t.includes("dispatch"),
    hint: ISSUE_HINTS.INVALID_CAMPAIGN_DISPATCH_CONFIG,
  },
  {
    when: (t) => t.includes("disconnect") || t.includes("unreachable"),
    hint: ISSUE_HINTS.DISCONNECTED_NODES,
  },
  { when: (t) => t.includes("edge"), hint: ISSUE_HINTS.INVALID_EDGE },
  {
    when: (t) =>
      t.includes("watch") || t.includes("contract") || t.includes("event"),
    hint: ISSUE_HINTS.WATCH_NO_EVENT,
  },
];

/** The fix-it hint for an issue code, or "" when we have nothing useful. */
export const hintForIssue = (...codes: (string | undefined)[]): string => {
  for (const code of codes) {
    if (!code) continue;
    const exact = ISSUE_HINTS[code.trim().toUpperCase()];
    if (exact) return exact;
  }
  const tokens = normalize(codes.filter(Boolean).join("_"));
  if (tokens.length === 0) return "";
  return FALLBACK_HINT_RULES.find((rule) => rule.when(tokens))?.hint ?? "";
};

export interface BuildLocalIssuesParams {
  nodes: IssueGraphNode[];
  edges: IssueGraphEdge[];
  /** The flow sends email but the org has no verified sender identity. */
  emailNeedsSender?: boolean;
  /** Types the backend's catalogs accept. Anything else is rejected with
   *  `UNSUPPORTED_NODE_TYPE`, so it is worth saying so on the canvas rather
   *  than at publish. Omit to skip the check. */
  supportedTypes?: ReadonlySet<string>;
}

export interface LocalParams {
  nodeId?: string;
  severity?: BuilderIssueSeverity;
}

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

/**
 * Server issues win over local guesses for the same step: the backend knows
 * exactly what it rejected, and showing both reads as two separate problems.
 */
export const mergeIssues = (
  local: BuilderIssue[],
  server: BuilderIssue[]
): BuilderIssue[] => {
  const serverNodeIds = new Set(
    server.map((issue) => issue.nodeId).filter(Boolean) as string[]
  );
  const hasServerGraphIssue = server.some((issue) => !issue.nodeId);
  const kept = local.filter((issue) =>
    issue.nodeId
      ? !serverNodeIds.has(issue.nodeId)
      : !(hasServerGraphIssue && issue.severity === "error")
  );
  const all = [...server, ...kept];
  // Errors first, then warnings; stable within each group.
  return [
    ...all.filter((issue) => issue.severity === "error"),
    ...all.filter((issue) => issue.severity === "warning"),
  ];
};

/** A one-line summary for the toast, e.g. "Send email - needs a subject". */
export const summarizeIssues = (issues: BuilderIssue[], max = 2): string => {
  const errors = issues.filter((issue) => issue.severity === "error");
  const shown = errors.slice(0, max).map((issue) => issue.message);
  const more = errors.length - shown.length;
  return `${shown.join("; ")}${more > 0 ? ` (+${more} more)` : ""}`;
};
