"use client";

import { TriggerMenu } from "./trigger-menu";

/** The empty canvas: asks how people start the loop. */
export function CanvasStart() {
  return (
    <div className="ab-start">
      <b>How do people start this Loop?</b>
      <span>
        Pick a way in: an on-chain event, a form, a list or a tag. You can add
        more than one, and someone starts when any of them happens. Then add
        what comes next with the +.
      </span>
      <TriggerMenu big />
    </div>
  );
}
