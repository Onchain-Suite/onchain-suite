import { Tick02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");

/** The "Finishes the automation" cap at the end of a path. */
export function EndMark() {
  return (
    <>
      <span className="ab-line" aria-hidden="true" />
      <span className="ab-end">
        <CheckIcon aria-hidden="true" />
        Finishes the automation
      </span>
    </>
  );
}
