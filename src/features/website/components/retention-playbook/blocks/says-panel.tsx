import { Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { RichText } from "@/website/components/retention-playbook/rich-text";
import { UI } from "@/website/data/retention-playbook";
import type { RichSegment } from "@/website/utils/glossary-marker";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const XMarkIcon = hugeicon(Cancel01Icon, "XMarkIcon");

const key = (segments: RichSegment[]) => segments.map((s) => s.text).join("");

export interface SaysPanelProps {
  always: RichSegment[][];
  never: RichSegment[][];
}

/** "What email says, and what it never says": two side-by-side lists. */
export function SaysPanel({ always, never }: SaysPanelProps) {
  return (
    <div className="rp-says">
      <div className="rp-says-col is-always">
        <p className="rp-says-k">{UI.always}</p>
        <ul>
          {always.map((item) => (
            <li key={key(item)}>
              <CheckIcon className="rp-says-icon" aria-hidden="true" />
              <span>
                <RichText segments={item} />
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="rp-says-col is-never">
        <p className="rp-says-k">{UI.never}</p>
        <ul>
          {never.map((item) => (
            <li key={key(item)}>
              <XMarkIcon className="rp-says-icon" aria-hidden="true" />
              <span>
                <RichText segments={item} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
