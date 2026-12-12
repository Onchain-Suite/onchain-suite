"use client";

import { useState } from "react";

import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import type { EventLeafDraft } from "@/automation/utils/conditions/condition-draft";
import { isEventNotReceived } from "@/automation/utils/conditions/event-leaf";
import { checkEventName } from "@/automation/utils/conditions/event-name";

export interface UseEventLeafDraftParams {
  leaf: EventLeafDraft;
  events: ConditionCatalog["events"];
  onChange: (next: EventLeafDraft) => void;
}

interface TypedEvent {
  /** What is in the box. */
  text: string;
  /** The rule's event this text was last reconciled with. */
  seen: string;
}

/**
 * The event-name box of an event rule. Only a name the backend would accept
 * reaches the draft; an invalid one stays in the box with its error and is
 * never saved. When the rule changes from outside (a reset, a server reload)
 * the box shows it.
 */
export function useEventLeafDraft({
  leaf,
  events,
  onChange,
}: UseEventLeafDraftParams) {
  const [state, setState] = useState<TypedEvent>({
    text: leaf.event,
    seen: leaf.event,
  });
  let { text } = state;
  if (leaf.event !== state.seen) {
    text = leaf.event;
    setState({ text, seen: leaf.event });
  }
  const check = checkEventName(text);
  const notReceived = isEventNotReceived(check, events);

  const typeName = (raw: string) => {
    const next = checkEventName(raw);
    setState((s) => ({ ...s, text: next.ok ? next.name : raw }));
    if (next.ok && next.name !== leaf.event) {
      onChange({ ...leaf, event: next.name });
    }
  };

  return { text, check, notReceived, typeName };
}
