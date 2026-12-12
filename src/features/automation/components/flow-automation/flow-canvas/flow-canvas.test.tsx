import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FlowCanvas, type FlowCanvasProps } from "./flow-canvas";
import type { FlowCardNode } from "./flow-card";
import type { StepMenuGroup } from "./step-menu";
import {
  buildFlowTree,
  type FlowEdgeLike,
  type FlowNodeLike,
} from "@/automation/utils/flow-tree";

const isTrigger = (n: FlowNodeLike) => n.type === "trigger";

const trigger = (id: string, label: string): FlowNodeLike => ({
  id,
  type: "trigger",
  data: { label },
});
const step = (id: string, type: string, label: string): FlowNodeLike => ({
  id,
  type,
  data: { label },
});
const edge = (
  source: string,
  target: string,
  handle?: string
): FlowEdgeLike => ({
  id: `${source}-${target}`,
  source,
  target,
  sourceHandle: handle ?? null,
});

const STEP_GROUPS: StepMenuGroup[] = [
  {
    label: "Actions",
    items: [
      { id: "email", label: "Send an email", hint: "Email them", icon: null },
      { id: "wait", label: "Wait", hint: "Pause", icon: null },
    ],
  },
];
const TRIGGER_GROUPS: StepMenuGroup[] = [
  {
    label: "Ways in",
    items: [{ id: "form", label: "A form", hint: "Form fills", icon: null }],
  },
];

interface SetupInput {
  nodes?: FlowNodeLike[];
  edges?: FlowEdgeLike[];
  split?: boolean;
  props?: Partial<FlowCanvasProps>;
}

function setup({
  nodes = [],
  edges = [],
  split = false,
  props = {},
}: SetupInput) {
  const tree = buildFlowTree(nodes, edges, isTrigger, split);
  const map = new Map<string, FlowCardNode>(nodes.map((n) => [n.id, n]));
  const handlers = {
    onSelect: vi.fn(),
    onInsert: vi.fn(),
    onMove: vi.fn(),
    onAddTrigger: vi.fn(),
    onSetSplit: vi.fn(),
  };
  const full: FlowCanvasProps = {
    tree,
    nodes: map,
    selected: null,
    severity: new Map(),
    stepGroups: STEP_GROUPS,
    triggerGroups: TRIGGER_GROUPS,
    showStats: false,
    ...handlers,
    ...props,
  };
  const utils = render(<FlowCanvas {...full} />);
  return { ...handlers, ...utils };
}

const canvas = () => screen.getByRole("region", { name: /Automation canvas/ });
const zoomLabel = () => screen.getByRole("button", { name: "Reset zoom" });

interface LayoutStub {
  stageWidth?: number;
}

/** jsdom has no layout, so give the scroller and stage fixed sizes. */
function stubLayout({ stageWidth = 1000 }: LayoutStub = {}) {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(524);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(500);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width: stageWidth,
    height: 500,
    top: 0,
    left: 0,
    right: stageWidth,
    bottom: 500,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
}

const SIMPLE_NODES = [
  trigger("t1", "On-chain event"),
  step("s1", "email", "Welcome"),
];
const SIMPLE_EDGES = [edge("t1", "s1")];

afterEach(() => {
  vi.restoreAllMocks();
});

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.scrollTo = vi.fn() as typeof Element.prototype.scrollTo;
  Element.prototype.scrollBy = vi.fn() as typeof Element.prototype.scrollBy;
});

describe("FlowCanvas empty and unknown data", () => {
  it("with no trigger, asks how people start and offers a way in", () => {
    setup({});
    expect(screen.getByText("How do people start this Loop?")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add a way in" })).toBeTruthy();
    expect(screen.queryByText("People start when")).toBeNull();
  });

  it("picking from the first-trigger menu adds that trigger", () => {
    const { onAddTrigger } = setup({});
    fireEvent.click(screen.getByRole("button", { name: "Add a way in" }));
    fireEvent.click(screen.getByRole("option", { name: /A form/ }));
    expect(onAddTrigger).toHaveBeenCalledTimes(1);
    expect(onAddTrigger).toHaveBeenCalledWith("form");
  });

  it("a trigger with unknown data still renders a card", () => {
    setup({ nodes: [{ id: "t1", type: "trigger" }] });
    expect(screen.getByRole("button", { name: /^Trigger: / })).toBeTruthy();
  });

  it("a flow with a trigger only ends with the finishes mark", () => {
    setup({ nodes: [trigger("t1", "On-chain event")] });
    expect(screen.getByText("Finishes the automation")).toBeTruthy();
    expect(screen.getByText("People start when")).toBeTruthy();
  });

  it("a step missing from the node map is skipped", () => {
    setup({
      nodes: SIMPLE_NODES,
      edges: SIMPLE_EDGES,
      props: { nodes: new Map([["t1", SIMPLE_NODES[0]]]) },
    });
    expect(
      screen.getByRole("button", { name: /Trigger: On-chain event/ })
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Welcome/ })).toBeNull();
  });
});

describe("FlowCanvas loaded", () => {
  it("renders the trigger and its step as cards", () => {
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    expect(
      screen.getByRole("button", { name: "Trigger: On-chain event" })
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Send an email: Welcome" })
    ).toBeTruthy();
  });

  it("selecting a card reports its id and deselecting reports null", () => {
    const first = setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.click(screen.getByRole("button", { name: /Send an email/ }));
    expect(first.onSelect).toHaveBeenCalledWith("s1");
    first.unmount();

    const second = setup({
      nodes: SIMPLE_NODES,
      edges: SIMPLE_EDGES,
      props: { selected: "s1" },
    });
    const card = screen.getByRole("button", { name: /Send an email/ });
    expect(card.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(card);
    expect(second.onSelect).toHaveBeenCalledWith(null);
  });

  it("clicking the empty canvas clears the selection", () => {
    const { onSelect } = setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.click(canvas());
    expect(onSelect).toHaveBeenCalledWith(null);
  });

  it("clicking a card does not clear the selection through the canvas", () => {
    const { onSelect } = setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.click(screen.getByRole("button", { name: /Trigger/ }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith("t1");
  });

  it("shows live stats only when asked, and real zero stays zero", () => {
    const nodes = [
      trigger("t1", "On-chain event"),
      {
        id: "s1",
        type: "email",
        data: { label: "Welcome", stats: { reached: 0, dropped: 0 } },
      },
    ];
    const { unmount } = setup({ nodes, edges: SIMPLE_EDGES });
    expect(screen.queryByText(/reached/)).toBeNull();
    unmount();
    setup({ nodes, edges: SIMPLE_EDGES, props: { showStats: true } });
    expect(screen.getByText("0 reached")).toBeTruthy();
  });

  it("unknown stats render nothing rather than 0", () => {
    const nodes = [
      trigger("t1", "On-chain event"),
      { id: "s1", type: "email", data: { label: "Welcome", stats: {} } },
    ];
    setup({ nodes, edges: SIMPLE_EDGES, props: { showStats: true } });
    expect(screen.queryByText(/reached/)).toBeNull();
  });

  it("flags a step that needs setup", () => {
    const nodes = [
      trigger("t1", "On-chain event"),
      { id: "s1", type: "email", data: { label: "Welcome", needsSetup: true } },
    ];
    setup({ nodes, edges: SIMPLE_EDGES });
    expect(
      screen.getByRole("button", {
        name: "Send an email: Welcome. To finish: Needs setup",
      })
    ).toBeTruthy();
  });

  it("lists steps that no path reaches as not connected", () => {
    setup({
      nodes: [...SIMPLE_NODES, step("s9", "wait", "Stray")],
      edges: SIMPLE_EDGES,
    });
    expect(screen.getByText(/Not connected to the flow/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Stray/ })).toBeTruthy();
  });

  it("renders an overlay when given one and nothing otherwise", () => {
    const { unmount } = setup({
      nodes: SIMPLE_NODES,
      edges: SIMPLE_EDGES,
      props: { overlay: <span>Analytics toggle</span> },
    });
    expect(screen.getByText("Analytics toggle")).toBeTruthy();
    unmount();
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    expect(screen.queryByText("Analytics toggle")).toBeNull();
  });

  it("draws both paths of an if / else with their labels", () => {
    const nodes = [
      trigger("t1", "Start"),
      step("b1", "branch", "Big holder"),
      step("y1", "email", "Yes mail"),
      step("n1", "wait", "No wait"),
    ];
    const edges = [
      edge("t1", "b1"),
      edge("b1", "y1", "yes"),
      edge("b1", "n1", "no"),
    ];
    setup({ nodes, edges });
    expect(screen.getByText("Yes")).toBeTruthy();
    expect(screen.getByText("No")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Yes mail/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /No wait/ })).toBeTruthy();
  });
});

describe("FlowCanvas inserting steps", () => {
  it("a plus on a line opens the step menu and inserts at those slots", () => {
    const { onInsert } = setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    const plus = screen.getAllByRole("button", { name: "Add a step here" });
    fireEvent.click(plus[0]);
    expect(screen.getByRole("dialog", { name: "Add a step" })).toBeTruthy();
    fireEvent.click(screen.getByRole("option", { name: /Wait/ }));
    expect(onInsert).toHaveBeenCalledTimes(1);
    expect(onInsert).toHaveBeenCalledWith(
      [{ source: "t1", handle: null, target: "s1", edgeId: "t1-s1" }],
      "wait"
    );
    expect(screen.queryByRole("dialog", { name: "Add a step" })).toBeNull();
  });

  it("the end of the flow has an add-at-the-end plus with an open slot", () => {
    const { onInsert } = setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.click(
      screen.getByRole("button", { name: "Add a step at the end" })
    );
    fireEvent.click(screen.getByRole("option", { name: /Send an email/ }));
    expect(onInsert).toHaveBeenCalledWith(
      [{ source: "s1", handle: null, target: null, edgeId: null }],
      "email"
    );
  });

  it("a trigger-only flow offers a plain add-a-step plus", () => {
    setup({ nodes: [trigger("t1", "Start")] });
    expect(
      screen.getByRole("button", { name: "Add a step here" })
    ).toBeTruthy();
  });

  it("only one menu is open at a time", () => {
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.click(
      screen.getAllByRole("button", { name: "Add a step here" })[0]
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Add a step at the end" })
    );
    expect(screen.getAllByRole("dialog", { name: "Add a step" })).toHaveLength(
      1
    );
  });
});

describe("FlowCanvas triggers", () => {
  it("with one trigger offers to add another way in", () => {
    const { onAddTrigger } = setup({
      nodes: SIMPLE_NODES,
      edges: SIMPLE_EDGES,
    });
    fireEvent.click(screen.getByRole("button", { name: "Add another way in" }));
    fireEvent.click(screen.getByRole("option", { name: /A form/ }));
    expect(onAddTrigger).toHaveBeenCalledWith("form");
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it("joins several triggers with OR and asks about first steps", () => {
    const { onSetSplit } = setup({
      nodes: [
        trigger("t1", "One"),
        trigger("t2", "Two"),
        step("s1", "email", "Mail"),
      ],
      edges: [edge("t1", "s1"), edge("t2", "s1")],
    });
    expect(screen.getByText("OR")).toBeTruthy();
    expect(
      screen.getByText("People start when any of these happen")
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("radio", { name: "Different first steps for each" })
    );
    expect(onSetSplit).toHaveBeenCalledWith(true);
  });

  it("hides the add button at the trigger limit", () => {
    setup({
      nodes: [
        trigger("t1", "One"),
        trigger("t2", "Two"),
        trigger("t3", "Three"),
      ],
    });
    expect(screen.queryByRole("button", { name: /way in/ })).toBeNull();
  });

  it("in split mode shows each lane and the shared flow after Then everyone", () => {
    const { onSetSplit } = setup({
      nodes: [
        trigger("t1", "One"),
        trigger("t2", "Two"),
        step("a1", "wait", "Lane A"),
        step("s1", "email", "Shared"),
      ],
      edges: [edge("t1", "a1"), edge("a1", "s1"), edge("t2", "s1")],
      split: true,
    });
    expect(screen.getByText("Then everyone")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Lane A/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Shared/ })).toBeTruthy();
    expect(screen.queryByText("OR")).toBeNull();
    // A lane holds a step, so the first steps cannot be merged back.
    const merge = screen.getByRole("radio", {
      name: "Same steps for everyone",
    });
    expect(merge).toBeDisabled();
    fireEvent.click(merge);
    expect(onSetSplit).not.toHaveBeenCalled();
  });

  it("in split mode with empty lanes, merging the first steps back is allowed", () => {
    const { onSetSplit } = setup({
      nodes: [
        trigger("t1", "One"),
        trigger("t2", "Two"),
        step("s1", "email", "Shared"),
      ],
      edges: [edge("t1", "s1"), edge("t2", "s1")],
      split: true,
    });
    fireEvent.click(
      screen.getByRole("radio", { name: "Same steps for everyone" })
    );
    expect(onSetSplit).toHaveBeenCalledWith(false);
  });
});

describe("FlowCanvas zoom controls", () => {
  it("starts at 100%", () => {
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    expect(zoomLabel().textContent).toBe("100%");
  });

  it("zooms in and out by ten points and resets", () => {
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(zoomLabel().textContent).toBe("90%");
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(zoomLabel().textContent).toBe("110%");
    fireEvent.click(zoomLabel());
    expect(zoomLabel().textContent).toBe("100%");
  });

  it("clamps zoom between 40% and 125%", () => {
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    for (let i = 0; i < 10; i++) {
      fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    }
    expect(zoomLabel().textContent).toBe("40%");
    for (let i = 0; i < 12; i++) {
      fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    }
    expect(zoomLabel().textContent).toBe("125%");
  });

  it("keyboard plus, equals, minus and 0 zoom when the canvas has focus", () => {
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.keyDown(canvas(), { key: "+" });
    expect(zoomLabel().textContent).toBe("110%");
    fireEvent.keyDown(canvas(), { key: "=" });
    expect(zoomLabel().textContent).toBe("120%");
    fireEvent.keyDown(canvas(), { key: "-" });
    expect(zoomLabel().textContent).toBe("110%");
    fireEvent.keyDown(canvas(), { key: "0" });
    expect(zoomLabel().textContent).toBe("100%");
  });

  it("ignores keys that come from inside the canvas", () => {
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.keyDown(screen.getByRole("button", { name: /Trigger/ }), {
      key: "+",
    });
    expect(zoomLabel().textContent).toBe("100%");
  });

  it("arrow keys pan the canvas by 60px", () => {
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.keyDown(canvas(), { key: "ArrowDown" });
    fireEvent.keyDown(canvas(), { key: "ArrowLeft" });
    const by = Element.prototype.scrollBy as unknown as ReturnType<
      typeof vi.fn
    >;
    expect(by).toHaveBeenNthCalledWith(1, 0, 60);
    expect(by).toHaveBeenNthCalledWith(2, -60, 0);
  });

  it("ctrl or cmd with the wheel zooms, a plain wheel does not", () => {
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.wheel(canvas(), { deltaY: 100 });
    expect(zoomLabel().textContent).toBe("100%");
    fireEvent.wheel(canvas(), { deltaY: 100, ctrlKey: true });
    expect(zoomLabel().textContent).toBe("80%");
    fireEvent.wheel(canvas(), { deltaY: -100, metaKey: true });
    expect(zoomLabel().textContent).toBe("100%");
  });

  it("fit to screen scales to the tighter of width and height and centres", () => {
    stubLayout();
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.click(screen.getByRole("button", { name: "Fit to screen" }));
    // across (524 - 24) / 1000 = 0.5, down (1000 - 24) / 500 > 1.
    expect(zoomLabel().textContent).toBe("50%");
    expect(Element.prototype.scrollTo).toHaveBeenCalledWith({
      top: 0,
      left: 238,
    });
  });

  it("fit to screen never goes below 40%", () => {
    stubLayout({ stageWidth: 100000 });
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    fireEvent.click(screen.getByRole("button", { name: "Fit to screen" }));
    expect(zoomLabel().textContent).toBe("40%");
  });
});

describe("FlowCanvas first-open fit", () => {
  function captureFrames() {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    return frames;
  }

  it("when the flow overflows, opens at the fit zoom but not below 70%", () => {
    stubLayout();
    const frames = captureFrames();
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    expect(frames).toHaveLength(1);
    act(() => frames[0](0));
    expect(zoomLabel().textContent).toBe("70%");
  });

  it("when everything fits, leaves the zoom at 100%", () => {
    const frames = captureFrames();
    setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    act(() => frames[0](0));
    expect(zoomLabel().textContent).toBe("100%");
  });

  it("fits only once, even as the flow changes", () => {
    const frames = captureFrames();
    const { rerender } = setup({ nodes: SIMPLE_NODES, edges: SIMPLE_EDGES });
    expect(frames).toHaveLength(1);
    rerender(<span />);
    expect(frames).toHaveLength(1);
  });

  it("does not schedule a fit while the flow has no steps", () => {
    const frames = captureFrames();
    setup({ nodes: [trigger("t1", "Start")] });
    expect(frames).toHaveLength(0);
  });
});

describe("FlowCanvas zoom group", () => {
  it("exposes the zoom controls as one labelled group", () => {
    setup({});
    const group = screen.getByRole("group", { name: "Zoom" });
    expect(within(group).getAllByRole("button")).toHaveLength(4);
  });
});
