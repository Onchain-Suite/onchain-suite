import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

interface ProjectChainChipsProps {
  selected: string[];
  chainLabel: (slug: string) => string;
  onToggle: (slug: string) => void;
}

/** The picked chains as removable chips under the picker. */
export function ProjectChainChips({
  selected,
  chainLabel,
  onToggle,
}: ProjectChainChipsProps) {
  if (selected.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {selected.map((slug) => (
        <span
          key={slug}
          className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-medium text-link"
        >
          {chainLabel(slug)}
          <button
            type="button"
            onClick={() => onToggle(slug)}
            aria-label={`Remove ${chainLabel(slug)}`}
            className="rounded-full transition-colors hover:text-foreground"
          >
            <Icon icon={Cancel01Icon} className="h-3.5 w-3.5" />
          </button>
        </span>
      ))}
    </div>
  );
}
