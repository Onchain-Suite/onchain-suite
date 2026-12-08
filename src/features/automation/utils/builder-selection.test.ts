import { describe, expect, it } from "vitest";

import {
  describeSelection,
  runtimeTriggerTypeFor,
  triggerResourceFor,
} from "./builder-selection";
import type { Node } from "@/automation/types/flow-graph";

const node = (type: string, data: Record<string, unknown> = {}): Node => ({
  id: "n1",
  type,
  position: { x: 0, y: 0 },
  data,
});

describe("describeSelection", () => {
  it("is empty with nothing selected", () => {
    const s = describeSelection(null);
    expect(s.data).toEqual({});
    expect(s.isTrigger).toBe(false);
    expect(s.hasDedicatedPanel).toBe(false);
  });

  it("recognizes an email node by renderer key or canonical action type", () => {
    expect(describeSelection(node("email")).isEmail).toBe(true);
    expect(
      describeSelection(node("action", { actionType: "send_email" })).isEmail
    ).toBe(true);
    expect(describeSelection(node("email")).hasDedicatedPanel).toBe(true);
  });

  it("routes add and remove tag to the tag panel, telling them apart", () => {
    const add = describeSelection(node("tag", { actionType: "add_tag" }));
    const remove = describeSelection(node("tag", { actionType: "remove_tag" }));
    expect(add.isTag).toBe(true);
    expect(add.isRemoveTag).toBe(false);
    expect(remove.isRemoveTag).toBe(true);
  });

  it("reads tags from the array, else the legacy single tag", () => {
    expect(
      describeSelection(node("tag", { tags: ["a", 1, "b"] })).tags
    ).toEqual(["a", "b"]);
    expect(describeSelection(node("tag", { tag: "legacy" })).tags).toEqual([
      "legacy",
    ]);
  });

  it("gives an off-chain trigger a resource picker, on-chain none", () => {
    const list = describeSelection(
      node("trigger", { triggerType: "segment_entered" })
    );
    expect(list.isTrigger).toBe(true);
    expect(list.triggerResource).toBe("list");
    expect(list.triggerIsOnchain).toBe(false);
  });

  it("treats the DeFi trigger as neither on-chain nor a resource", () => {
    const defi = describeSelection(
      node("trigger", { triggerType: "defi_health_factor" })
    );
    expect(defi.isDefiHealthTrigger).toBe(true);
    expect(defi.triggerIsOnchain).toBe(false);
    expect(defi.triggerResource).toBeNull();
  });

  it("uses the first present of nodeType / triggerType / actionType as schema key", () => {
    expect(
      describeSelection(node("trigger", { triggerType: "form_submitted" }))
        .schemaType
    ).toBe("form_submitted");
    expect(describeSelection(node("wait")).schemaType).toBe("wait");
  });
});

describe("triggerResourceFor", () => {
  it("maps each off-chain family", () => {
    expect(triggerResourceFor("tag_added")).toBe("tag");
    expect(triggerResourceFor("email_clicked")).toBe("campaign");
    expect(triggerResourceFor("form_submitted")).toBe("form");
    expect(triggerResourceFor("swap_completed")).toBeNull();
  });
});

describe("runtimeTriggerTypeFor", () => {
  const trigger = node("trigger");
  it("has no test event for non-triggers or the DeFi trigger", () => {
    expect(runtimeTriggerTypeFor(node("wait"), {})).toBeNull();
    expect(
      runtimeTriggerTypeFor(trigger, { triggerType: "defi_health_factor" })
    ).toBeNull();
  });

  it("picks by type or label, in order", () => {
    expect(
      runtimeTriggerTypeFor(trigger, { triggerType: "segment_entered" })
    ).toBe("segment_entered");
    expect(runtimeTriggerTypeFor(trigger, { triggerType: "list_joined" })).toBe(
      "list_joined"
    );
    expect(
      runtimeTriggerTypeFor(trigger, { triggerType: "email_opened" })
    ).toBe("email_opened");
    expect(
      runtimeTriggerTypeFor(trigger, { triggerType: "health_threshold" })
    ).toBe("health_threshold");
    expect(runtimeTriggerTypeFor(trigger, { label: "A form" })).toBe(
      "form_submitted"
    );
    expect(
      runtimeTriggerTypeFor(trigger, { triggerType: "swap_completed" })
    ).toBe("onchain_event");
  });
});
