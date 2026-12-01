import { describe, expect, it } from "vitest";

import { protocolTemplates } from "../data/protocol-templates";
import { buildLocalIssues } from "./builder-issues";
import { nodeSetupIssue } from "./node-setup-issue";
import { buildTemplateGraph } from "./template-graph";

/*
 * Regression: a trigger built from a template sits on the generic "trigger"
 * card and records its real type only in data.type / data.nodeType. The
 * setup check read the card key, took "Joins your list" for a generic on-chain
 * trigger, asked it for a contract (WATCH_NO_ADDRESS) and the go-live gate
 * refused to publish, while the backend raised nothing.
 */

const templateTrigger = (id: string) => {
  const template = protocolTemplates.find((t) => t.id === id);
  if (!template) throw new Error(`no template ${id}`);
  const graph = buildTemplateGraph(template);
  const trigger = graph.nodes.find((n) => n.type === "trigger");
  if (!trigger) throw new Error(`template ${id} has no trigger`);
  return trigger;
};

const OFFCHAIN_PRESETS = new Set([
  "list_joined",
  "segment_entered",
  "form_submitted",
  "email_opened",
  "email_clicked",
  "tag_added",
]);

describe("template-built triggers: setup check", () => {
  it("does not ask an Activation-nudges list trigger with a list for a contract", () => {
    const trigger = templateTrigger("passport-activation");
    const data = { ...trigger.data, listId: "seg_1", segmentId: "seg_1" };

    // Exactly what the canvas passes: the card key as the trigger type.
    expect(
      nodeSetupIssue({
        type: "trigger",
        isTrigger: true,
        triggerType: "trigger",
        data,
      })
    ).toBeNull();
    // And with no declared trigger type at all.
    expect(
      nodeSetupIssue({ type: "trigger", isTrigger: true, data })
    ).toBeNull();
  });

  it("does not block go-live on it", () => {
    const trigger = templateTrigger("passport-activation");
    const issues = buildLocalIssues({
      nodes: [
        {
          id: trigger.id,
          type: "trigger",
          label: "Joins your list",
          isTrigger: true,
          triggerType: "trigger",
          wireType: "list_joined",
          data: { ...trigger.data, listId: "seg_1" },
        },
      ],
      edges: [],
    });
    expect(issues.map((i) => i.code)).not.toContain("WATCH_NO_ADDRESS");
  });

  it("holds no off-chain template trigger for a contract", () => {
    const offchain = protocolTemplates.flatMap((t) =>
      t.steps.flatMap((s) =>
        s.kind === "trigger" && OFFCHAIN_PRESETS.has(s.triggerPreset)
          ? [templateTrigger(t.id)]
          : []
      )
    );
    expect(offchain.length).toBeGreaterThan(0);
    for (const trigger of offchain) {
      expect(
        nodeSetupIssue({
          type: "trigger",
          isTrigger: true,
          triggerType: "trigger",
          data: trigger.data,
        })?.code
      ).not.toBe("WATCH_NO_ADDRESS");
    }
  });

  it("still asks a genuine on-chain trigger with no contract for one", () => {
    expect(
      nodeSetupIssue({
        type: "trigger",
        isTrigger: true,
        triggerType: "trigger",
        data: { type: "swap_completed", nodeType: "swap_completed" },
      })?.code
    ).toBe("WATCH_NO_ADDRESS");
    // A legacy generic trigger that records nothing is on-chain too.
    expect(
      nodeSetupIssue({ type: "trigger", isTrigger: true, data: {} })?.code
    ).toBe("WATCH_NO_ADDRESS");
  });
});
