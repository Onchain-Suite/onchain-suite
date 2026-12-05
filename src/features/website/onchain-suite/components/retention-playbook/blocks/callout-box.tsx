import {
  Alert02Icon,
  CheckmarkBadge01Icon,
  InformationCircleIcon as InformationCircleGlyph,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { RichText } from "@/features/website/onchain-suite/components/retention-playbook/rich-text";
import type { RichSegment } from "@/features/website/onchain-suite/utils/glossary-marker";

const CheckBadgeIcon = hugeicon(CheckmarkBadge01Icon, "CheckBadgeIcon");
const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);
const InformationCircleIcon = hugeicon(
  InformationCircleGlyph,
  "InformationCircleIcon"
);

const ICONS = {
  rules: CheckBadgeIcon,
  warning: ExclamationTriangleIcon,
  note: InformationCircleIcon,
};

/** A boxed aside: the house rules, a warning line, or a note. */
export function CalloutBox({
  tone,
  title,
  text,
  items,
}: {
  tone: keyof typeof ICONS;
  title: string;
  text?: RichSegment[];
  items?: RichSegment[][];
}) {
  const Icon = ICONS[tone];
  const List = tone === "rules" ? "ol" : "ul";
  return (
    <div className={`rp-box is-${tone}`}>
      <p className="rp-box-title">
        <Icon className="rp-box-icon" aria-hidden="true" />
        {title}
      </p>
      {text && (
        <p className="rp-box-text">
          <RichText segments={text} />
        </p>
      )}
      {items && (
        <List className="rp-box-list">
          {items.map((item) => (
            <li key={item.map((s) => s.text).join("")}>
              <RichText segments={item} />
            </li>
          ))}
        </List>
      )}
    </div>
  );
}
