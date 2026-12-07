import { XMarkIcon } from "./audience-icons";

export interface TagChipsProps {
  tags: string[];
  onRemove: (tag: string) => void;
}

/** The chosen tags as removable chips. */
export function TagChips({ tags, onRemove }: TagChipsProps) {
  return (
    <div className="abp-chips">
      {tags.map((tag) => (
        <span key={tag} className="abp-chip">
          {tag}
          <button
            type="button"
            aria-label={`Remove ${tag}`}
            onClick={() => onRemove(tag)}
          >
            <XMarkIcon aria-hidden="true" />
          </button>
        </span>
      ))}
    </div>
  );
}
