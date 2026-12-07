import { memo } from "react";

import { EyeIcon } from "./email-icons";
import {
  EMAIL_DESIGN_WIDTH,
  EMAIL_THUMB_INITIAL_SCALE,
} from "@/automation/constants/email-step";
import { useFitScale } from "@/automation/hooks/use-fit-scale";

export interface EmailThumbProps {
  html: string;
  onOpen: () => void;
}

/** A 600px email drawn at the panel's width: a picture, nothing in it runs. */
export const EmailThumb = memo(function EmailThumb({
  html,
  onOpen,
}: EmailThumbProps) {
  const { ref, scale } = useFitScale<HTMLDivElement>(
    EMAIL_DESIGN_WIDTH,
    EMAIL_THUMB_INITIAL_SCALE
  );
  return (
    <div className="abp-thumb" ref={ref}>
      <iframe
        title="Pasted email"
        tabIndex={-1}
        aria-hidden="true"
        sandbox=""
        srcDoc={html}
        style={{ transform: `scale(${scale})` }}
      />
      <button type="button" className="abp-thumb__open" onClick={onOpen}>
        <span>
          <EyeIcon aria-hidden="true" className="h-3.5 w-3.5" />
          Preview
        </span>
      </button>
    </div>
  );
});
