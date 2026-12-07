import { isJsonObject } from "@/lib/utils";

import { asString } from "@/automation/utils/coerce";

/** The setup hint of a canvas node that still needs setup, else "". */
export function setupHintOf(canvasData: unknown): string {
  return isJsonObject(canvasData) && canvasData.needsSetup === true
    ? asString(canvasData.setupHint)
    : "";
}
