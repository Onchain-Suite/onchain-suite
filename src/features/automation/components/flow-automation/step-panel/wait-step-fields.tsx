"use client";

import {
  PROPERTY_HINT_CLASS,
  PROPERTY_INPUT_CLASS,
  PROPERTY_LABEL_CLASS,
} from "../property-select";
import { asString } from "@/features/automation/utils/coerce";
import { parseDurationToSeconds } from "@/features/automation/utils/node-setup-issue";

/** The Wait step's settings. */
export function WaitStepFields({
  selectedNodeData,
  updateSelectedNodeData,
}: {
  selectedNodeData: Record<string, unknown>;
  updateSelectedNodeData: (patch: Record<string, unknown>) => void;
}) {
  return (
    <div className="space-y-2">
      <label className={PROPERTY_LABEL_CLASS}>Duration</label>
      <input
        type="text"
        className={PROPERTY_INPUT_CLASS}
        value={asString(selectedNodeData.duration)}
        onChange={(e) => {
          // The runtime wants a positive `seconds`, not
          // prose - without this the step reads "Wait 2
          // days" on the canvas and publish still fails
          // with INVALID_WAIT_CONFIG.
          const duration = e.target.value;
          updateSelectedNodeData({
            duration,
            seconds: parseDurationToSeconds(duration),
          });
        }}
        placeholder="e.g. 2 days"
      />
      <p className={PROPERTY_HINT_CLASS}>
        {parseDurationToSeconds(selectedNodeData.duration) > 0
          ? `How long to wait before the next step. Saved as ${parseDurationToSeconds(
              selectedNodeData.duration
            ).toLocaleString()} seconds.`
          : "How long to wait before the next step - e.g. 30 minutes, 2 days, 1 week."}
      </p>
    </div>
  );
}
