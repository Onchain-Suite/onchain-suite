import type { BranchHandle } from "@/automation/utils/flow-tree";

/** What each fork path is called on the canvas. */
export const PATH_LABELS: Record<BranchHandle, string> = {
  yes: "Yes",
  no: "No",
  matched: "Did it",
  timeout: "Didn't happen in time",
};

export const ZOOM_MIN = 0.4;
export const ZOOM_MAX = 1.25;
export const ZOOM_STEP = 0.1;
/** Wheel zoom: zoom change per wheel delta unit (with ctrl or cmd held). */
export const WHEEL_ZOOM_FACTOR = 0.002;
/** Arrow-key pan distance in px. */
export const PAN_STEP = 60;
/** Room left around the flow when fitting it to the viewport. */
export const FIT_PADDING = 24;
/** Lowest zoom the first-open fit may choose, so the flow stays readable. */
export const OPEN_FIT_FLOOR = 0.7;

/** Menu key of the "Add a way in" popover; step menus use their slot key. */
export const TRIGGER_MENU_KEY = "trigger";
