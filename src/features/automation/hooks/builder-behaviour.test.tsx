import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useBuilderGraph } from "./use-builder-graph";
import { useBuilderHydration } from "./use-builder-hydration";
import { useBuilderIssues } from "./use-builder-issues";
import { useBuilderSave } from "./use-builder-save";
import { useCanvasNodes } from "./use-canvas-nodes";
import { useFlowEditing } from "./use-flow-editing";
import { useStepMutations } from "./use-step-mutations";
import type { Edge, Node } from "@/automation/types/flow-graph";

/*
 * Pins the builder's behaviour at the hook level with real graph data, so the
 * same file must pass unchanged after the canvas library is swapped. Nothing
 * here touches the canvas library's internals: only the builder's own hooks.
 */

const service = vi.hoisted(() => ({
  saveBuilder: vi.fn(),
  saveBuilderDraft: vi.fn(),
  createAutomation: vi.fn(),
  updateAutomation: vi.fn(),
  validateBuilder: vi.fn(),
  getBuilder: vi.fn(),
  getTriggerSchema: vi.fn(),
  getActionSchema: vi.fn(),
}));
const toastMock = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: toastMock }));
vi.mock("@/automation/automation.service", () => ({
  automationService: service,
}));
vi.mock("@/campaigns", () => ({ campaignsService: {} }));
vi.mock("@/audience", () => ({
  audienceKeys: {},
  audienceQueries: {},
  audienceService: {},
}));

const catalog = (type: string, label: string) =>
  ({ type, label, icon: null }) as never;
const TRIGGERS = [catalog("swap_completed", "Swap completed")];
const ACTIONS = [
  catalog("send_email", "Send email"),
  catalog("add_tag", "Add tag"),
];
const SUPPORTED = new Set(["swap_completed", "send_email", "add_tag"]);

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

interface HarnessOptions {
  isNew?: boolean;
  automationId?: string;
  presendRun?: (arg: {
    attempt: (ack?: string[]) => Promise<unknown>;
  }) => Promise<unknown>;
}

/** The builder's real hooks wired the way `useAutomationBuilder` wires them. */
function useHarness({
  isNew = false,
  automationId = "auto-1",
  presendRun = ({ attempt }) => attempt(),
}: HarnessOptions = {}) {
  const graph = useBuilderGraph(automationId);
  const editing = useFlowEditing({
    nodes: graph.nodes,
    edges: graph.edges,
    setNodes: graph.setNodes,
    setEdges: graph.setEdges,
    setSelectedNode: graph.setSelectedNode,
    flowSettings: graph.flowSettings,
    setFlowSettings: graph.setFlowSettings,
    isNew,
    triggerCatalog: TRIGGERS,
    actionCatalog: ACTIONS,
  });
  const issues = useBuilderIssues({
    nodes: graph.nodes,
    edges: graph.edges,
    graphKey: graph.graphKey,
    supportedNodeTypes: SUPPORTED,
    emailNeedsSender: false,
    watches: undefined,
    focusNode: graph.focusNode,
  });
  const hydration = useBuilderHydration({
    automationId,
    isNew: true, // hydrate by hand: no query fires, `hydrateBuilderState` is real
    nodes: graph.nodes,
    selectedNode: graph.selectedNode,
    setNodes: graph.setNodes,
    setEdges: graph.setEdges,
    setSelectedNode: graph.setSelectedNode,
    setFlowSettings: graph.setFlowSettings,
    setAutomationData: graph.setAutomationData,
    setWatchIssues: issues.setWatchIssues,
  });
  const save = useBuilderSave({
    automationId,
    isNew,
    nodes: graph.nodes,
    edges: graph.edges,
    flowSettings: graph.flowSettings,
    automationData: graph.automationData,
    presend: {
      presendGate: { run: presendRun },
      presendSteps: {},
    } as never,
    hydrateBuilderState: hydration.hydrateBuilderState,
    recordServerIssues: issues.recordServerIssues,
    reportGraphError: issues.reportGraphError,
  });
  return { graph, editing, issues, hydration, save };
}

const setup = (options?: HarnessOptions) =>
  renderHook(() => useHarness(options), { wrapper });

const idsOf = (nodes: Node[]) => nodes.map((n) => n.id);
const pairsOf = (edges: Edge[]) =>
  edges.map(
    (e) =>
      `${e.source}>${e.target}${e.sourceHandle ? `:${e.sourceHandle}` : ""}`
  );

/** Lets the schema fetches that follow an add settle into the graph. */
const settle = () => act(async () => {});

let clock = 1_000;

beforeEach(() => {
  vi.clearAllMocks();
  clock = 1_000;
  vi.spyOn(Date, "now").mockImplementation(() => ++clock);
  service.getTriggerSchema.mockResolvedValue({});
  service.getActionSchema.mockResolvedValue({});
  service.updateAutomation.mockResolvedValue({});
  service.saveBuilderDraft.mockResolvedValue({});
  service.saveBuilder.mockResolvedValue({});
});

/** Adds a trigger and then a chain of steps below it, one after another. */
function buildFlow(
  hook: ReturnType<typeof setup>,
  steps: string[] = ["send_email"]
) {
  act(() => hook.result.current.editing.addTrigger("swap_completed"));
  for (const type of steps) {
    const { flowTree } = hook.result.current.editing;
    const { tails } = flowTree.path;
    act(() => hook.result.current.editing.insertAt(tails, type));
  }
}

describe("adding a trigger and then steps", () => {
  it("starts with an empty canvas and no selection", () => {
    const hook = setup();
    expect(hook.result.current.graph.nodes).toEqual([]);
    expect(hook.result.current.graph.edges).toEqual([]);
    expect(hook.result.current.graph.selectedNode).toBeNull();
  });

  it("adds a trigger with the renderer key, canonical type and selects it", () => {
    const hook = setup();
    act(() => hook.result.current.editing.addTrigger("swap_completed"));

    const [trigger] = hook.result.current.graph.nodes;
    expect(trigger.type).toBe("trigger");
    expect(trigger.data).toMatchObject({
      label: "Swap completed",
      nodeType: "swap_completed",
      triggerType: "swap_completed",
    });
    expect(hook.result.current.graph.selectedNode).toBe(trigger.id);
    expect(hook.result.current.graph.edges).toEqual([]);
  });

  it("chains steps after the trigger in the order they were added", () => {
    const hook = setup();
    buildFlow(hook, ["send_email", "add_tag"]);

    const { nodes, edges } = hook.result.current.graph;
    expect(nodes.map((n) => n.type)).toEqual(["trigger", "email", "tag"]);
    expect(pairsOf(edges)).toEqual([
      `${nodes[0].id}>${nodes[1].id}`,
      `${nodes[1].id}>${nodes[2].id}`,
    ]);
    expect(hook.result.current.graph.selectedNode).toBe(nodes[2].id);
  });

  it("inserts a step in the middle of an existing edge and keeps the chain whole", () => {
    const hook = setup();
    buildFlow(hook, ["send_email", "add_tag"]);
    const [trigger, email, tag] = hook.result.current.graph.nodes;

    const slotsBeforeTag =
      hook.result.current.editing.flowTree.path.steps.find(
        (s) => s.item.id === tag.id
      )?.slots ?? [];
    act(() =>
      hook.result.current.editing.insertAt(slotsBeforeTag, "send_email")
    );

    const { nodes, edges } = hook.result.current.graph;
    const [, , , inserted] = nodes;
    expect(idsOf(nodes)).toEqual([trigger.id, email.id, tag.id, inserted.id]);
    expect(pairsOf(edges).sort()).toEqual(
      [
        `${trigger.id}>${email.id}`,
        `${email.id}>${inserted.id}`,
        `${inserted.id}>${tag.id}`,
      ].sort()
    );
  });

  it("limits a flow to three triggers and tells the user", () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    act(() => hook.result.current.editing.addTrigger("swap_completed"));
    act(() => hook.result.current.editing.addTrigger("swap_completed"));
    expect(
      hook.result.current.graph.nodes.filter((n) => n.type === "trigger")
    ).toHaveLength(3);

    act(() => hook.result.current.editing.addTrigger("swap_completed"));
    expect(
      hook.result.current.graph.nodes.filter((n) => n.type === "trigger")
    ).toHaveLength(3);
    expect(toastMock.error).toHaveBeenCalledWith(
      "A flow can start from up to 3 triggers."
    );
  });

  it("wires every extra trigger into the step the flow already starts with", () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    act(() => hook.result.current.editing.addTrigger("swap_completed"));

    const { nodes, edges } = hook.result.current.graph;
    const [t1, email, t2] = nodes;
    expect(pairsOf(edges).sort()).toEqual(
      [`${t1.id}>${email.id}`, `${t2.id}>${email.id}`].sort()
    );
  });

  it("fetches the backend schema for a step added to a saved automation only", () => {
    const saved = setup({ isNew: false });
    buildFlow(saved, ["send_email"]);
    expect(service.getTriggerSchema).toHaveBeenCalledWith("swap_completed");
    expect(service.getActionSchema).toHaveBeenCalledWith("send_email");

    vi.clearAllMocks();
    const fresh = setup({ isNew: true });
    buildFlow(fresh, ["send_email"]);
    expect(service.getTriggerSchema).not.toHaveBeenCalled();
    expect(service.getActionSchema).not.toHaveBeenCalled();
  });

  it("keeps a new step when its schema fetch fails", async () => {
    service.getActionSchema.mockRejectedValue(new Error("down"));
    const hook = setup({ isNew: false });
    buildFlow(hook, ["send_email"]);
    await waitFor(() => expect(service.getActionSchema).toHaveBeenCalled());
    expect(hook.result.current.graph.nodes).toHaveLength(2);
  });

  it("merges the fetched schema into the step's data", async () => {
    service.getActionSchema.mockResolvedValue({ fields: ["subject"] });
    const hook = setup({ isNew: false });
    buildFlow(hook, ["send_email"]);
    await waitFor(() =>
      expect(hook.result.current.graph.nodes[1].data).toMatchObject({
        schema: { fields: ["subject"] },
        nodeType: "send_email",
      })
    );
  });
});

describe("connecting, reconnecting and removing", () => {
  it("connects a new step to the open end of the trigger with a single edge", () => {
    const hook = setup();
    act(() => hook.result.current.editing.addTrigger("swap_completed"));
    const [trigger] = hook.result.current.graph.nodes;
    const { tails } = hook.result.current.editing.flowTree.path;
    expect(tails.map((t) => t.source)).toEqual([trigger.id]);

    act(() => hook.result.current.editing.insertAt(tails, "add_tag"));
    const { nodes, edges } = hook.result.current.graph;
    expect(pairsOf(edges)).toEqual([`${trigger.id}>${nodes[1].id}`]);
  });

  it("re-points an edge at a new target when a step is moved", () => {
    const hook = setup();
    buildFlow(hook, ["send_email", "add_tag", "send_email"]);
    const [trigger, a, b, c] = hook.result.current.graph.nodes;

    // Move the last step to sit right after the trigger.
    const slots =
      hook.result.current.editing.flowTree.path.steps.find(
        (s) => s.item.id === a.id
      )?.slots ?? [];
    act(() => hook.result.current.editing.moveTo(c.id, slots));

    const { edges } = hook.result.current.graph;
    expect(pairsOf(edges).sort()).toEqual(
      [`${trigger.id}>${c.id}`, `${c.id}>${a.id}`, `${a.id}>${b.id}`].sort()
    );
    expect(edges.every((e) => e.target !== e.source)).toBe(true);
  });

  it("nudges a step down one place and keeps every node reachable", () => {
    const hook = setup();
    buildFlow(hook, ["send_email", "add_tag"]);
    const [trigger, email, tag] = hook.result.current.graph.nodes;

    act(() => hook.result.current.editing.nudge(email.id, 1));

    expect(pairsOf(hook.result.current.graph.edges).sort()).toEqual(
      [`${trigger.id}>${tag.id}`, `${tag.id}>${email.id}`].sort()
    );
  });

  it("deletes a middle step, closes the gap and drops its edges", () => {
    const hook = setup();
    buildFlow(hook, ["send_email", "add_tag"]);
    const [trigger, email, tag] = hook.result.current.graph.nodes;

    act(() => hook.result.current.editing.removeNode(email.id));

    const { nodes, edges } = hook.result.current.graph;
    expect(idsOf(nodes)).toEqual([trigger.id, tag.id]);
    expect(pairsOf(edges)).toEqual([`${trigger.id}>${tag.id}`]);
    expect(
      edges.some((e) => e.source === email.id || e.target === email.id)
    ).toBe(false);
  });

  it("deletes the last step and leaves the trigger with no outgoing edge", () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    const [trigger, email] = hook.result.current.graph.nodes;

    act(() => hook.result.current.editing.removeNode(email.id));

    expect(idsOf(hook.result.current.graph.nodes)).toEqual([trigger.id]);
    expect(hook.result.current.graph.edges).toEqual([]);
  });

  it("clears the selection when the selected step is removed", () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    const [, email] = hook.result.current.graph.nodes;
    expect(hook.result.current.graph.selectedNode).toBe(email.id);

    act(() => hook.result.current.editing.removeNode(email.id));
    expect(hook.result.current.graph.selectedNode).toBeNull();
  });

  it("drops a dangling selection when its node disappears from the graph", async () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    const [, email] = hook.result.current.graph.nodes;
    act(() => hook.result.current.graph.setSelectedNode(email.id));

    act(() =>
      hook.result.current.graph.setNodes((nds) =>
        nds.filter((n) => n.id !== email.id)
      )
    );
    await waitFor(() =>
      expect(hook.result.current.graph.selectedNode).toBeNull()
    );
  });

  it("ignores removing an id that is not in the graph", () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    const before = pairsOf(hook.result.current.graph.edges);

    act(() => hook.result.current.editing.removeNode("nope"));

    expect(hook.result.current.graph.nodes).toHaveLength(2);
    expect(pairsOf(hook.result.current.graph.edges)).toEqual(before);
  });
});

describe("dragging and position", () => {
  it("keeps a moved node's position and leaves its edges alone", () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    const [, email] = hook.result.current.graph.nodes;
    const before = pairsOf(hook.result.current.graph.edges);

    act(() =>
      hook.result.current.graph.setNodes((nds) =>
        nds.map((n) =>
          n.id === email.id ? { ...n, position: { x: 240, y: 75 } } : n
        )
      )
    );

    const [, moved] = hook.result.current.graph.nodes;
    expect(moved.position).toEqual({ x: 240, y: 75 });
    expect(pairsOf(hook.result.current.graph.edges)).toEqual(before);
  });

  it("keeps the position when the graph is saved", async () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    const [, email] = hook.result.current.graph.nodes;
    act(() =>
      hook.result.current.graph.setNodes((nds) =>
        nds.map((n) =>
          n.id === email.id ? { ...n, position: { x: 12, y: 34 } } : n
        )
      )
    );

    act(() => {
      hook.result.current.save.handleSave();
    });
    await waitFor(() => expect(service.saveBuilderDraft).toHaveBeenCalled());

    const sent = service.saveBuilderDraft.mock.calls.at(-1)?.[1] as {
      nodes: Node[];
    };
    expect(sent.nodes.find((n) => n.id === email.id)?.position).toEqual({
      x: 12,
      y: 34,
    });
  });

  it("does not change the graph identity key when only a position changes", () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    const key = hook.result.current.graph.graphKey;

    act(() =>
      hook.result.current.graph.setNodes((nds) =>
        nds.map((n) => ({ ...n, position: { x: 999, y: 999 } }))
      )
    );
    expect(hook.result.current.graph.graphKey).toBe(key);
  });
});

describe("save and reload", () => {
  it("sends canonical node types, keeps renderer keys and the flow settings", async () => {
    const hook = setup();
    buildFlow(hook, ["send_email", "add_tag"]);
    act(() =>
      hook.result.current.graph.setFlowSettings({
        splitEntries: false,
        reentry: "once",
      })
    );

    act(() => {
      hook.result.current.save.handleSave();
    });
    await waitFor(() => expect(service.saveBuilderDraft).toHaveBeenCalled());

    const [id, body] = service.saveBuilderDraft.mock.calls.at(-1) as [
      string,
      { nodes: Node[]; edges: Edge[]; settings: unknown },
    ];
    expect(id).toBe("auto-1");
    expect(body.nodes.map((n) => n.type)).toEqual([
      "swap_completed",
      "send_email",
      "add_tag",
    ]);
    expect(
      body.nodes.map((n) => (n.data as { rendererType: string }).rendererType)
    ).toEqual(["trigger", "email", "tag"]);
    expect(body.edges).toHaveLength(2);
    expect(body.settings).toEqual({ splitEntries: false, reentry: "once" });
    expect(service.updateAutomation).toHaveBeenCalledWith("auto-1", {
      name: "Untitled Automation",
      description: "",
    });
  });

  it("reloads the saved payload into the same nodes and edges", async () => {
    const author = setup();
    buildFlow(author, ["send_email", "add_tag"]);
    await settle();
    act(() => {
      author.result.current.save.handleSave();
    });
    await waitFor(() => expect(service.saveBuilderDraft).toHaveBeenCalled());
    const payload = service.saveBuilderDraft.mock.calls.at(-1)?.[1] as Record<
      string,
      unknown
    >;

    const reader = setup();
    act(() => reader.result.current.hydration.hydrateBuilderState(payload));

    const original = author.result.current.graph;
    const loaded = reader.result.current.graph;
    expect(idsOf(loaded.nodes)).toEqual(idsOf(original.nodes));
    expect(loaded.nodes.map((n) => n.type)).toEqual(
      original.nodes.map((n) => n.type)
    );
    expect(loaded.nodes.map((n) => n.position)).toEqual(
      original.nodes.map((n) => n.position)
    );
    expect(pairsOf(loaded.edges)).toEqual(pairsOf(original.edges));
  });

  it("marks every reloaded edge as the addable renderer and clears the selection", () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    act(() =>
      hook.result.current.hydration.hydrateBuilderState({
        nodes: hook.result.current.graph.nodes,
        edges: hook.result.current.graph.edges,
      })
    );
    expect(
      hook.result.current.graph.edges.every((e) => e.type === "addable")
    ).toBe(true);
    expect(hook.result.current.graph.selectedNode).toBeNull();
  });

  it("restores flow settings and status from the stored graph", () => {
    const hook = setup();
    act(() =>
      hook.result.current.hydration.hydrateBuilderState({
        nodes: [],
        edges: [],
        status: "active",
        settings: { splitEntries: true },
      })
    );
    expect(hook.result.current.graph.flowSettings).toEqual({
      splitEntries: true,
    });
    expect(hook.result.current.graph.automationData.status).toBe("active");
  });

  it("converts canonical backend types to renderer keys on load", () => {
    const hook = setup();
    act(() =>
      hook.result.current.hydration.hydrateBuilderState({
        nodes: [
          {
            id: "t",
            type: "swap_completed",
            position: { x: 0, y: 0 },
            data: { triggerType: "swap_completed" },
          },
          { id: "a", type: "send_email", position: { x: 0, y: 0 }, data: {} },
        ],
        edges: [{ id: "e", source: "t", target: "a" }],
      })
    );
    expect(hook.result.current.graph.nodes.map((n) => n.type)).toEqual([
      "trigger",
      "email",
    ]);
    expect(hook.result.current.graph.nodes[1].data).toMatchObject({
      nodeType: "send_email",
    });
  });

  it("drops placeholder nodes and their edges from the saved payload", async () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    act(() =>
      hook.result.current.graph.setNodes((nds) => [
        ...nds,
        { id: "ph", type: "placeholder", position: { x: 0, y: 0 }, data: {} },
      ])
    );
    act(() =>
      hook.result.current.graph.setEdges((eds) => [
        ...eds,
        {
          id: "e-ph",
          source: hook.result.current.graph.nodes[1].id,
          target: "ph",
        },
      ])
    );

    act(() => {
      hook.result.current.save.handleSave();
    });
    await waitFor(() => expect(service.saveBuilderDraft).toHaveBeenCalled());

    const body = service.saveBuilderDraft.mock.calls.at(-1)?.[1] as {
      nodes: Node[];
      edges: Edge[];
    };
    expect(body.nodes.map((n) => n.id)).not.toContain("ph");
    expect(body.edges.map((e) => e.target)).not.toContain("ph");
  });

  it("refuses an explicit save without a name and reports it", async () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    act(() =>
      hook.result.current.graph.setAutomationData((d) => ({ ...d, name: "  " }))
    );

    await act(async () => {
      await hook.result.current.save.saveMutation
        .mutateAsync()
        .catch(() => undefined);
    });

    expect(service.saveBuilder).not.toHaveBeenCalled();
    expect(toastMock.error).toHaveBeenCalledWith("Automation name is required");
  });

  it("hydrates the graph the explicit save returns", async () => {
    service.saveBuilder.mockResolvedValue({
      nodes: [
        { id: "only", type: "send_email", position: { x: 1, y: 2 }, data: {} },
      ],
      edges: [],
      status: "draft",
    });
    const hook = setup();
    buildFlow(hook, ["send_email"]);

    await act(async () => {
      await hook.result.current.save.saveMutation.mutateAsync();
    });

    await waitFor(() =>
      expect(idsOf(hook.result.current.graph.nodes)).toEqual(["only"])
    );
  });
});

describe("failure paths", () => {
  it("surfaces a rejected save, stops the spinner and keeps the edits", async () => {
    service.saveBuilderDraft.mockRejectedValue(new Error("boom"));
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    await settle();
    const before = pairsOf(hook.result.current.graph.edges);
    const { graphKey } = hook.result.current.graph;

    act(() => {
      hook.result.current.save.handleSave();
    });
    expect(hook.result.current.save.isSaving).toBe(true);

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("boom"));
    await waitFor(() => expect(hook.result.current.save.isSaving).toBe(false));
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(hook.result.current.graph.nodes).toHaveLength(2);
    expect(pairsOf(hook.result.current.graph.edges)).toEqual(before);
    expect(hook.result.current.graph.graphKey).toBe(graphKey);
  });

  it("reports a successful draft save with a toast", async () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    act(() => {
      hook.result.current.save.handleSave();
    });
    await waitFor(() =>
      expect(toastMock.success).toHaveBeenCalledWith("Draft saved.")
    );
    expect(hook.result.current.save.isSaving).toBe(false);
  });

  it("puts the backend's per-step errors in the issue list when a save is rejected", async () => {
    const rejection = Object.assign(
      new Error("Automation builder graph is invalid"),
      {
        code: "AUTOMATION_BUILDER_INVALID",
        details: {
          errors: [
            {
              code: "INVALID_EMAIL_SUBJECT",
              nodeId: "x",
              message: "Needs a subject",
            },
          ],
        },
      }
    );
    service.saveBuilder.mockRejectedValue(rejection);
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    await settle();

    await act(async () => {
      await hook.result.current.save.saveMutation
        .mutateAsync()
        .catch(() => undefined);
    });

    await waitFor(() =>
      expect(
        hook.result.current.issues.issues.some((i) => i.source === "server")
      ).toBe(true)
    );
    expect(toastMock.error).toHaveBeenCalledWith(
      expect.stringContaining("Can't save yet")
    );
  });

  it("falls back to a generic message for a rejection with no per-step detail", async () => {
    const rejection = Object.assign(
      new Error("Automation builder graph is invalid"),
      {
        code: "AUTOMATION_BUILDER_INVALID",
      }
    );
    service.saveBuilder.mockRejectedValue(rejection);
    const hook = setup();
    buildFlow(hook, ["send_email"]);

    await act(async () => {
      await hook.result.current.save.saveMutation
        .mutateAsync()
        .catch(() => undefined);
    });

    expect(toastMock.error).toHaveBeenCalledWith(
      "This flow can't be saved yet - check the issue list above the canvas."
    );
  });

  it("loads an empty payload as an empty canvas without throwing", () => {
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    act(() => hook.result.current.hydration.hydrateBuilderState({}));
    expect(hook.result.current.graph.nodes).toEqual([]);
    expect(hook.result.current.graph.edges).toEqual([]);
  });

  it("loads a null or non-object payload as an empty canvas", () => {
    const hook = setup();
    act(() => hook.result.current.hydration.hydrateBuilderState(null));
    expect(hook.result.current.graph.nodes).toEqual([]);
    act(() => hook.result.current.hydration.hydrateBuilderState("garbage"));
    expect(hook.result.current.graph.nodes).toEqual([]);
  });

  it("treats non-array nodes and edges from the server as empty", () => {
    const hook = setup();
    act(() =>
      hook.result.current.hydration.hydrateBuilderState({
        nodes: { not: "an array" },
        edges: "nope",
      })
    );
    expect(hook.result.current.graph.nodes).toEqual([]);
    expect(hook.result.current.graph.edges).toEqual([]);
  });

  it("does not wipe the existing settings when the server sends none", () => {
    const hook = setup();
    act(() => hook.result.current.graph.setFlowSettings({ reentry: "once" }));
    act(() =>
      hook.result.current.hydration.hydrateBuilderState({
        nodes: [],
        edges: [],
      })
    );
    expect(hook.result.current.graph.flowSettings).toEqual({ reentry: "once" });
  });

  it("shows the local empty-flow issue after a malformed payload empties the canvas", () => {
    const hook = setup();
    act(() =>
      hook.result.current.hydration.hydrateBuilderState({ nodes: "x" })
    );
    expect(hook.result.current.issues.issues.map((i) => i.code)).toEqual([
      "EMPTY_FLOW",
    ]);
  });

  it("marks a backend verdict stale once a step is edited", async () => {
    const rejection = Object.assign(
      new Error("Automation builder graph is invalid"),
      {
        code: "AUTOMATION_BUILDER_INVALID",
        details: {
          errors: [
            {
              code: "INVALID_EMAIL_SUBJECT",
              nodeId: "x",
              message: "Needs a subject",
            },
          ],
        },
      }
    );
    service.saveBuilder.mockRejectedValue(rejection);
    const hook = setup();
    buildFlow(hook, ["send_email"]);
    await settle();
    await act(async () => {
      await hook.result.current.save.saveMutation
        .mutateAsync()
        .catch(() => undefined);
    });
    await waitFor(() =>
      expect(hook.result.current.issues.serverVerdictStale).toBe(false)
    );
    expect(
      hook.result.current.issues.issues.some((i) => i.source === "server")
    ).toBe(true);

    act(() =>
      hook.result.current.graph.setNodes((nds) =>
        nds.map((n) => ({
          ...n,
          data: { ...(n.data as object), subject: "Hi" },
        }))
      )
    );
    expect(hook.result.current.issues.serverVerdictStale).toBe(true);
    expect(
      hook.result.current.issues.issues.some((i) => i.source === "server")
    ).toBe(false);
  });
});

describe("duplicate and no-op edits", () => {
  it("moving a step onto the place it already holds leaves one edge per link", () => {
    const hook = setup();
    buildFlow(hook, ["send_email", "add_tag"]);
    const [, email] = hook.result.current.graph.nodes;
    const before = pairsOf(hook.result.current.graph.edges).sort();
    const slots =
      hook.result.current.editing.flowTree.path.steps.find(
        (s) => s.item.id === email.id
      )?.slots ?? [];

    act(() => hook.result.current.editing.moveTo(email.id, slots));

    const after = pairsOf(hook.result.current.graph.edges).sort();
    expect(new Set(after).size).toBe(after.length);
    expect(after).toEqual(before);
  });

  it("nudging the first step up or the last step down changes nothing", () => {
    const hook = setup();
    buildFlow(hook, ["send_email", "add_tag"]);
    const [, email, tag] = hook.result.current.graph.nodes;
    const before = pairsOf(hook.result.current.graph.edges);

    act(() => hook.result.current.editing.nudge(email.id, -1));
    act(() => hook.result.current.editing.nudge(tag.id, 1));

    expect(pairsOf(hook.result.current.graph.edges)).toEqual(before);
  });

  it("never wires a step to itself", () => {
    const hook = setup();
    buildFlow(hook, ["send_email", "add_tag"]);
    const { edges } = hook.result.current.graph;
    expect(edges.every((e) => e.source !== e.target)).toBe(true);
    expect(new Set(pairsOf(edges)).size).toBe(edges.length);
  });
});

/** Gives the trigger the contract it watches, so only the steps can fail. */
const watchAContract = (hook: ReturnType<typeof setup>) =>
  act(() =>
    hook.result.current.graph.setNodes((nds) =>
      nds.map((n) =>
        n.type === "trigger"
          ? { ...n, data: { ...(n.data as object), contractAddress: "0xabc" } }
          : n
      )
    )
  );

describe("builder issues for real graphs", () => {
  const codes = (hook: ReturnType<typeof setup>) =>
    hook.result.current.issues.issues.map((i) => i.code);

  it("flags an empty flow", () => {
    const hook = setup({ isNew: true });
    expect(codes(hook)).toEqual(["EMPTY_FLOW"]);
    expect(hook.result.current.issues.errorIssues).toHaveLength(1);
  });

  it("flags a flow with no trigger", () => {
    const hook = setup({ isNew: true });
    act(() =>
      hook.result.current.graph.setNodes([
        {
          id: "e1",
          type: "email",
          position: { x: 0, y: 0 },
          data: { subject: "Hi", templateId: "t" },
        },
      ])
    );
    expect(codes(hook)).toContain("MISSING_TRIGGER");
  });

  it("warns about a step the trigger cannot reach, without blocking", () => {
    const hook = setup({ isNew: true });
    buildFlow(hook, ["send_email"]);
    act(() =>
      hook.result.current.graph.setNodes((nds) => [
        ...nds,
        {
          id: "tag-orphan",
          type: "tag",
          position: { x: 0, y: 0 },
          data: { tag: "vip", nodeType: "add_tag" },
        },
      ])
    );
    const orphan = hook.result.current.issues.issues.find(
      (i) => i.code === "DISCONNECTED_NODES"
    );
    expect(orphan).toMatchObject({ nodeId: "tag-orphan", severity: "warning" });
    expect(hook.result.current.issues.issuesByNodeId.get("tag-orphan")).toBe(
      "warning"
    );
  });

  it("flags an unfinished step and ties the issue to that step", () => {
    const hook = setup({ isNew: true });
    buildFlow(hook, ["send_email"]);
    const [, email] = hook.result.current.graph.nodes;
    const unfinished = hook.result.current.issues.issues.find(
      (i) => i.nodeId === email.id
    );
    expect(unfinished).toMatchObject({ severity: "error", source: "local" });
    expect(hook.result.current.issues.issuesByNodeId.get(email.id)).toBe(
      "error"
    );
  });

  it("clears the unfinished-step issue once the step is filled in", () => {
    const hook = setup({ isNew: true });
    buildFlow(hook, ["add_tag"]);
    watchAContract(hook);
    const [, tag] = hook.result.current.graph.nodes;
    expect(hook.result.current.issues.issuesByNodeId.get(tag.id)).toBe("error");

    act(() =>
      hook.result.current.graph.setNodes((nds) =>
        nds.map((n) =>
          n.id === tag.id
            ? { ...n, data: { ...(n.data as object), tag: "vip" } }
            : n
        )
      )
    );
    expect(hook.result.current.issues.issues).toEqual([]);
  });

  it("reports no issues for a valid trigger and finished step", () => {
    const hook = setup({ isNew: true });
    buildFlow(hook, ["add_tag"]);
    watchAContract(hook);
    act(() =>
      hook.result.current.graph.setNodes((nds) =>
        nds.map((n) =>
          n.type === "tag"
            ? { ...n, data: { ...(n.data as object), tags: ["vip"] } }
            : n
        )
      )
    );
    expect(hook.result.current.issues.issues).toEqual([]);
    expect(hook.result.current.issues.errorIssues).toEqual([]);
  });

  it("flags a trigger with no steps after it", () => {
    const hook = setup({ isNew: true });
    act(() => hook.result.current.editing.addTrigger("swap_completed"));
    watchAContract(hook);
    expect(codes(hook)).toEqual(["NO_ACTIONS"]);
  });

  it("flags a step type the backend does not support", () => {
    const hook = setup({ isNew: true });
    buildFlow(hook, ["send_email"]);
    act(() =>
      hook.result.current.graph.setNodes((nds) =>
        nds.map((n) =>
          n.type === "email"
            ? { ...n, type: "mystery", data: { nodeType: "mystery" } }
            : n
        )
      )
    );
    expect(codes(hook)).toContain("UNSUPPORTED_NODE_TYPE");
  });
});

describe("canvas nodes", () => {
  it("decorates each node and keys the map by node id", () => {
    const hook = setup({ isNew: true });
    buildFlow(hook, ["add_tag"]);
    const { nodes, edges } = hook.result.current.graph;
    const canvas = renderHook(
      () =>
        useCanvasNodes({
          automationId: "auto-1",
          isNew: true,
          nodes,
          edges,
          issuesByNodeId: new Map([[nodes[1].id, "error" as const]]),
          watches: undefined,
        }),
      { wrapper }
    );
    expect([...canvas.result.current.canvasNodeMap.keys()]).toEqual(
      idsOf(nodes)
    );
    expect(canvas.result.current.showAnalytics).toBe(false);
  });

  it("builds an empty map for an empty graph", () => {
    const canvas = renderHook(
      () =>
        useCanvasNodes({
          automationId: "auto-1",
          isNew: true,
          nodes: [],
          edges: [],
          issuesByNodeId: new Map(),
          watches: undefined,
        }),
      { wrapper }
    );
    expect(canvas.result.current.canvasNodeMap.size).toBe(0);
  });
});

describe("step mutations", () => {
  it("refuses a test trigger on an unsaved automation and says why", async () => {
    const hook = renderHook(
      () =>
        useStepMutations({
          automationId: "new-id",
          isNew: true,
          selectedNode: null,
          node: null,
          selection: { data: {}, tags: [] } as never,
          updateSelectedNodeData: vi.fn(),
          reportGraphError: vi.fn(),
        }),
      { wrapper }
    );
    await act(async () => {
      await hook.result.current.runtimeTriggerMutation
        .mutateAsync()
        .catch(() => undefined);
    });
    expect(toastMock.error).toHaveBeenCalledWith(
      "Save the automation before sending a test trigger"
    );
  });
});
